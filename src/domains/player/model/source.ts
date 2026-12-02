import { z } from "zod";
import {
  builtinRegistry,
  prepareContent,
  type BlockAddress,
  type Result,
  type Diagnostic,
  type StoryDocument,
} from "@/core";
import { addressSchema, identifierSchema } from "@/core/story/identifiers";
import { storySchema } from "@/core/story/schema";
import { validateStory } from "@/core/story/validation";
import { diagnostic } from "@/core/shared/diagnostics";
import {
  draftAssetSchema,
  draftCharacterSchema,
  type Draft,
} from "@/domains/stories/model/schema";
export const playerSourceSchema = z.strictObject({
  story: storySchema,
  simulationStart: addressSchema.optional(),
  deferredConversationIds: z.array(identifierSchema).max(1000).optional(),
  characters: z.array(draftCharacterSchema),
  assets: z.array(draftAssetSchema),
});
export type PlayerSource = z.infer<typeof playerSourceSchema>;
// A start in a later chapter also keeps its conversation out of an earlier release's inbox.
export function deferredConversations(chapters: Draft["chapters"]) {
  const ids = new Set<string>();
  for (const chapter of chapters)
    for (const scene of chapter.scenes)
      for (const block of scene.graph.blocks) {
        const config = block.config;
        if (
          block.type === "conversation.start" &&
          config &&
          typeof config === "object" &&
          "conversationId" in config &&
          typeof config.conversationId === "string"
        )
          ids.add(config.conversationId);
      }
  return ids;
}
/** Validate the phone features needed by precisely the scenes being shipped. */
export function phoneAppDiagnostics(
  enabledApps: readonly string[],
  blocks: readonly { readonly type: string }[],
): readonly Diagnostic[] {
  const available = ["messages", "contacts", "notifications", "settings"];
  if (enabledApps.some((id) => !available.includes(id)))
    return [diagnostic("phone.apps_unsupported")];
  if (
    !enabledApps.includes("messages") &&
    blocks.some(
      (b) =>
        b.type.startsWith("message.") ||
        b.type === "choice" ||
        b.type === "conversation.start",
    )
  )
    return [diagnostic("phone.messages_required")];
  return [];
}

/** Only include scenes transitively referenced from the requested start. No invented endings. */
export function sourceFromDraft(
  draft: Draft,
  start?: BlockAddress,
  selectedChapters = draft.chapters,
): Result<PlayerSource> {
  const scenes = selectedChapters.flatMap((chapter) =>
    chapter.scenes.map((scene) => ({ chapter, scene })),
  );
  const first = scenes.find(
    ({ scene }) => scene.id === (start?.sceneId ?? draft.entrySceneId),
  );
  if (
    !first ||
    (start &&
      (first.chapter.id !== start.chapterId ||
        !first.scene.graph.blocks.some((b) => b.id === start.blockId)))
  )
    return { ok: false, diagnostics: [diagnostic("draft.not_playable")] };
  const firstBlockId = first.scene.graph.entryBlockId ?? start?.blockId;
  if (!firstBlockId)
    return { ok: false, diagnostics: [diagnostic("draft.not_playable")] };
  const entry = {
    chapterId: first.chapter.id,
    sceneId: first.scene.id,
    blockId: firstBlockId,
  };
  const included = new Set<string>(),
    pending = [entry.sceneId];
  while (pending.length) {
    const id = pending.pop()!;
    if (included.has(id)) continue;
    included.add(id);
    const scene = scenes.find((item) => item.scene.id === id)?.scene;
    for (const b of scene?.graph.blocks ?? []) {
      if (b.type !== "scene.transition") continue;
      const config = b.config as { target?: { sceneId?: string } };
      if (config.target?.sceneId) pending.push(config.target.sceneId);
    }
  }
  const chapters = selectedChapters
    .map((c, order) => ({
      ...c,
      order,
      scenes: c.scenes
        .filter((s) => included.has(s.id))
        .map((s) => ({
          ...s,
          graph: {
            ...s.graph,
            entryBlockId:
              s.id === entry.sceneId ? entry.blockId : s.graph.entryBlockId,
          },
        })),
    }))
    .filter((c) => c.scenes.length);
  const unfinished = chapters.flatMap((c) =>
    c.scenes.flatMap((s) =>
      s.graph.blocks
        .filter((b) => b.draft)
        .map((b) =>
          diagnostic("studio.block_incomplete", [], {
            chapterId: c.id,
            sceneId: s.id,
            blockId: b.id,
          }),
        ),
    ),
  );
  if (unfinished.length) return { ok: false, diagnostics: unfinished };
  const appIssues = phoneAppDiagnostics(
    draft.settings.enabledApps,
    chapters.flatMap((c) => c.scenes.flatMap((s) => s.graph.blocks)),
  );
  if (appIssues.length) return { ok: false, diagnostics: appIssues };
  const validated = validateStory(
    {
      formatVersion: "1.0.0",
      storyId: draft.storyId,
      draftRevision: draft.revision,
      metadata: draft.metadata,
      settings: draft.settings,
      characters: draft.characters.map(
        ({ id, displayName, avatarAssetId }) => ({
          id,
          displayName,
          ...(avatarAssetId ? { avatarAssetId } : {}),
        }),
      ),
      conversations: draft.conversations,
      variables: draft.variables.filter(
        (v) => v.scope !== "scene" || included.has(v.ownerId!),
      ),
      assets: draft.assets
        .filter((a) => a.state === "ready")
        .map(({ id, mimeType, label }) => ({ id, mimeType, label })),
      entryPoint: entry,
      chapters,
    },
    builtinRegistry,
  );
  if (!validated.ok) return validated;
  const scheduled = deferredConversations(draft.chapters);
  const deferred = draft.conversations
    .map((c) => c.id)
    .filter((id) => scheduled.has(id));
  return {
    ok: true,
    value: playerSourceSchema.parse({
      story: validated.value.story,
      ...(start ? { simulationStart: start } : {}),
      ...(deferred.length ? { deferredConversationIds: deferred } : {}),
      characters: draft.characters,
      assets: draft.assets.filter((a) => a.state === "ready"),
    }),
  };
}
export function preparePlayer(source: PlayerSource, releaseId: string) {
  return prepareContent(
    source.story as StoryDocument,
    releaseId,
    builtinRegistry,
  );
}
