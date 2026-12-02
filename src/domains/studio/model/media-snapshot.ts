import { canonicalJson } from "@/core/shared/json";
import type { SceneDocument, StudioScene } from "./schema";
/** Resource imports may advance the revision, never replace a different scene. */
export function studioMediaSnapshot(
  source: StudioScene,
  document: SceneDocument = {
    graph: source.scene.graph,
    layout: source.layout,
  },
): string {
  return canonicalJson({
    ...source,
    scene: { ...source.scene, graph: document.graph },
    layout: document.layout,
    context: {
      ...source.context,
      revision: 0,
      assets: [],
      chapters: source.context.chapters.map((chapter) => ({
        ...chapter,
        scenes: chapter.scenes.map((scene) =>
          scene.id === source.scene.id
            ? {
                ...scene,
                blockIds: document.graph.blocks.map((block) => block.id),
              }
            : scene,
        ),
      })),
    },
  });
}
