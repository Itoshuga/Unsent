import { z } from "zod";
import { identifierSchema } from "@/core/story/identifiers";
import { isLocale } from "@/i18n/locales";
import { getRequestOrigin } from "@/config/server-env";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createSceneRepository } from "@/infrastructure/supabase/scene-repository";
import { intentHash } from "@/infrastructure/supabase/story-command-identity";
import { saveScene } from "@/domains/studio/application/save-scene";
import { StoryFault } from "@/domains/stories/model/faults";
type Context = {
  params: Promise<{ locale: string; storyId: string; sceneId: string }>;
};
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(request: Request, { params }: Context) {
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
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) return reply({ error: "not_found" }, 401);
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: "invalid" }, 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 5 * 1024 * 1024) {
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
    let input: unknown;
    try {
      input = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return reply({ error: "invalid" }, 400);
    }
    const receipt = await saveScene(
      createSceneRepository(client),
      storyId,
      sceneId,
      input,
      intentHash,
    );
    return reply({ receipt });
  } catch (error) {
    const code = error instanceof StoryFault ? error.code : "unavailable";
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
