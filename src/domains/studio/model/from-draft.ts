import type { Draft } from "@/domains/stories/model/schema";
import type { StudioScene } from "./schema";
import type { DeepReadonly, JsonValue } from "@/core/shared/json";
export function addresses(
  input: DeepReadonly<JsonValue>,
): readonly { chapterId: string; sceneId: string; blockId: string }[] {
  const result: { chapterId: string; sceneId: string; blockId: string }[] = [],
    pending: unknown[] = [input];
  while (pending.length) {
    const value = pending.pop();
    if (!value || typeof value !== "object") continue;
    if (Array.isArray(value)) pending.push(...value);
    else {
      const o = value as Record<string, unknown>;
      if (
        typeof o.chapterId === "string" &&
        typeof o.sceneId === "string" &&
        typeof o.blockId === "string"
      )
        result.push({
          chapterId: o.chapterId,
          sceneId: o.sceneId,
          blockId: o.blockId,
        });
      pending.push(...Object.values(o));
    }
  }
  return result;
}
export function studioSceneFromDraft(
  draft: Draft,
  sceneId: string,
): StudioScene {
  const chapters = draft.chapters.map((c) => ({
    id: c.id,
    title: c.title,
    scenes: c.scenes.map((s) => ({
      id: s.id,
      title: s.title,
      blockIds: s.graph.blocks.map((b) => b.id),
    })),
  }));
  const chapter = draft.chapters.find((c) =>
      c.scenes.some((s) => s.id === sceneId),
    ),
    scene = chapter?.scenes.find((s) => s.id === sceneId);
  if (!chapter || !scene) throw new Error("Missing scene");
  const incomingBlockIds = [
    ...new Set(
      draft.chapters.flatMap((c) =>
        c.scenes
          .filter((s) => s.id !== sceneId)
          .flatMap((s) =>
            s.graph.blocks.flatMap((b) =>
              addresses(b.config)
                .filter((a) => a.sceneId === sceneId)
                .map((a) => a.blockId),
            ),
          ),
      ),
    ),
  ];
  return {
    context: {
      storyId: draft.storyId,
      revision: draft.revision,
      metadata: draft.metadata,
      settings: draft.settings,
      chapters,
      characters: draft.characters,
      conversations: draft.conversations,
      variables: draft.variables,
      assets: draft.assets,
    },
    chapterId: chapter.id,
    scene,
    layout: { version: 1, nodes: [], viewport: null },
    incomingBlockIds,
  };
}
