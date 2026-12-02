import { z } from "zod";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import { sourceFromDraft } from "@/domains/player/model/source";
import { isLocale } from "@/i18n/locales";
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
export async function GET(
  request: Request,
  { params }: { params: Promise<{ locale: string; storyId: string }> },
) {
  const { locale, storyId } = await params;
  if (!isLocale(locale) || !z.uuid().safeParse(storyId).success)
    return reply({ error: "invalid" }, 400);
  const query = z
    .object({
      revision: z.coerce.number().int().nonnegative(),
      scope: z.enum(["story", "chapter", "scene", "block"]),
      sceneId: z.string().min(1).max(128),
      chapterId: z.string().min(1).max(128),
      blockId: z.string().max(128),
    })
    .safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return reply({ error: "invalid" }, 400);
  const client = await createServerSupabase();
  if (!client) return reply({ error: "unavailable" }, 503);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) return reply({ error: "unauthorized" }, 401);
  try {
    const draft = await createStoryRepository(client).load(storyId);
    if (!draft) return reply({ error: "not_found" }, 404);
    const q = query.data;
    if (draft.revision !== q.revision) return reply({ error: "conflict" }, 409);
    const chapter = draft.chapters.find((c) => c.id === q.chapterId),
      scene =
        q.scope === "chapter"
          ? chapter?.scenes[0]
          : chapter?.scenes.find((s) => s.id === q.sceneId),
      blockId = q.scope === "block" ? q.blockId : scene?.graph.entryBlockId;
    if (q.scope !== "story" && (!chapter || !scene || !blockId))
      return reply({
        source: null,
        diagnostics: [
          { code: "draft.not_playable", severity: "error", path: [] },
        ],
      });
    const result = sourceFromDraft(
      draft,
      q.scope === "story"
        ? undefined
        : { chapterId: chapter!.id, sceneId: scene!.id, blockId: blockId! },
    );
    return reply(
      result.ok
        ? { source: result.value }
        : { source: null, diagnostics: result.diagnostics },
    );
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}
