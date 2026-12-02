import { z } from "zod";
import { isLocale } from "@/i18n/locales";
import { identifierSchema } from "@/core/story/identifiers";
import { getRequestOrigin } from "@/config/server-env";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createSceneRepository } from "@/infrastructure/supabase/scene-repository";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import {
  intentHash,
  commandIds,
} from "@/infrastructure/supabase/story-command-identity";
import { studioMediaSnapshot } from "@/domains/studio/model/media-snapshot";
import { commandSchema } from "@/domains/stories/model/schema";
import { isStudioProjectCommand } from "@/domains/studio/model/project-commands";
import { editDraft } from "@/domains/stories/application/edit-draft";
import { StoryFault } from "@/domains/stories/model/faults";
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/);
const inputSchema = z.strictObject({
  commandId: z.uuid(),
  expectedRevision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  fingerprint,
  documentFingerprint: fingerprint,
  command: commandSchema,
});
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(
  request: Request,
  {
    params,
  }: { params: Promise<{ locale: string; storyId: string; sceneId: string }> },
) {
  const { locale, storyId, sceneId } = await params;
  if (
    !isLocale(locale) ||
    !z.uuid().safeParse(storyId).success ||
    !identifierSchema.safeParse(sceneId).success
  )
    return reply({ error: "invalid" }, 400);
  try {
    if (
      request.headers.get("origin") !==
      (await getRequestOrigin(request.headers, request.url))
    )
      return reply({ error: "invalid" }, 403);
  } catch {
    return reply({ error: "invalid" }, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply({ error: "invalid" }, 415);
  const client = await createServerSupabase();
  if (!client) return reply({ error: "unavailable" }, 503);
  const auth = await client.auth.getUser();
  if (auth.error || !auth.data.user) return reply({ error: "not_found" }, 401);
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new StoryFault("invalid");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 128 * 1024) {
        await reader.cancel();
        return reply({ error: "limit" }, 413);
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed = inputSchema.safeParse(
      JSON.parse(new TextDecoder().decode(bytes)),
    );
    if (!parsed.success) throw new StoryFault("invalid");
    const input = parsed.data;
    if (!isStudioProjectCommand(input.command)) throw new StoryFault("invalid");
    const stories = createStoryRepository(client),
      scenes = createSceneRepository(client);
    const hash = intentHash({
      operation: "studio.resources",
      storyId,
      sceneId,
      ...input,
    });
    let receipt = await stories.receipt(input.commandId, storyId, hash);
    if (!receipt) {
      const before = await scenes.load(storyId, sceneId);
      if (!before) throw new StoryFault("not_found");
      if (
        intentHash({ graph: before.scene.graph, layout: before.layout }) !==
          input.documentFingerprint ||
        before.context.revision !== input.expectedRevision ||
        intentHash(JSON.parse(studioMediaSnapshot(before))) !==
          input.fingerprint
      )
        throw new StoryFault("conflict");
      receipt = await editDraft(
        stories,
        {
          storyId,
          commandId: input.commandId,
          expectedRevision: input.expectedRevision,
          command: input.command,
          intentHash: hash,
        },
        commandIds(input.commandId),
      );
    }
    const source = await scenes.load(storyId, sceneId);
    if (
      !source &&
      (input.command.type === "chapter.delete" ||
        input.command.type === "scene.delete")
    ) {
      const current = await stories.load(storyId);
      if (!current || current.revision !== receipt.revision)
        throw new StoryFault("conflict");
      return reply({ source: null });
    }
    if (!source || source.context.revision !== receipt.revision)
      throw new StoryFault("conflict");
    return reply({ source });
  } catch (error) {
    const code =
      error instanceof StoryFault
        ? error.code
        : error instanceof SyntaxError
          ? "invalid"
          : "unavailable";
    return reply(
      { error: code },
      code === "conflict"
        ? 409
        : code === "not_found"
          ? 404
          : code === "unavailable"
            ? 503
            : 400,
    );
  }
}
