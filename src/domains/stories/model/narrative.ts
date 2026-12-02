import { builtinRegistry } from "@/core/blocks/builtins";
import { diagnostic, type Result } from "@/core/shared/diagnostics";
import type { StoryDocument } from "@/core/story/schema";
import { validateStory } from "@/core/story/validation";
import type { Draft } from "./schema";

export function toNarrativeDocument(draft: Draft): Result<StoryDocument> {
  const chapter = draft.chapters.find((item) =>
    item.scenes.some(({ id }) => id === draft.entrySceneId),
  );
  const scene = chapter?.scenes.find(({ id }) => id === draft.entrySceneId);
  if (!chapter || !scene?.graph.entryBlockId)
    return { ok: false, diagnostics: [diagnostic("draft.not_playable")] };
  if (
    draft.chapters.some((c) =>
      c.scenes.some((s) => s.graph.blocks.some((b) => b.draft)),
    )
  )
    return { ok: false, diagnostics: [diagnostic("studio.block_incomplete")] };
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
      variables: draft.variables,
      assets: draft.assets
        .filter(({ state }) => state === "ready")
        .map(({ id, mimeType, label }) => ({ id, mimeType, label })),
      chapters: draft.chapters.map((chapter, order) => ({ ...chapter, order })),
      entryPoint: {
        chapterId: chapter.id,
        sceneId: scene.id,
        blockId: scene.graph.entryBlockId,
      },
    },
    builtinRegistry,
  );
  return validated.ok ? { ok: true, value: validated.value.story } : validated;
}
