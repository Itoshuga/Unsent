import type { BlockRegistry, PreparedBlock } from "../blocks/contracts";
import {
  diagnostic,
  NarrativeFault,
  type BlockAddress,
  type Result,
} from "../shared/diagnostics";
import type { SceneGraph, StoryDocument, StoryIndex } from "../story/schema";
import { indexStory, validateStory } from "../story/validation";

export interface CompiledScene {
  readonly graph: SceneGraph;
  readonly blocks: ReadonlyMap<string, PreparedBlock>;
  readonly connections: ReadonlyMap<string, string>;
}
export interface NarrativeContent {
  readonly story: StoryDocument;
  readonly releaseId: string;
  readonly index: StoryIndex;
  scene(sceneId: string): CompiledScene;
  hasAddress(address: BlockAddress): boolean;
}

// Compilation is lazy by scene. Only validated, frozen narrative data enters the runtime.
// A transport/streaming adapter is intentionally outside this phase's in-memory source.
export function prepareContent(
  input: unknown,
  releaseId: string,
  registry: BlockRegistry,
): Result<NarrativeContent> {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      releaseId,
    )
  )
    return { ok: false, diagnostics: [diagnostic("content.invalid_release")] };
  const validated = validateStory(input, registry);
  if (!validated.ok) return validated;
  const { story } = validated.value;
  const index = indexStory(story);
  const graphs = new Map(
    story.chapters.flatMap((chapter) =>
      chapter.scenes.map((scene) => [scene.id, scene.graph] as const),
    ),
  );
  const compiled = new Map<string, CompiledScene>();
  return {
    ok: true,
    value: Object.freeze({
      story,
      releaseId,
      index,
      hasAddress(address: BlockAddress) {
        return (
          index.sceneChapters.get(address.sceneId) === address.chapterId &&
          !!index.blocksByScene.get(address.sceneId)?.has(address.blockId)
        );
      },
      scene(sceneId: string): CompiledScene {
        const cached = compiled.get(sceneId);
        if (cached) return cached;
        const graph = graphs.get(sceneId);
        if (!graph) throw new NarrativeFault("content.scene_missing");
        const blocks = new Map<string, PreparedBlock>();
        for (const block of graph.blocks) {
          const result = registry.prepare(block);
          if (!result.ok) throw new NarrativeFault("content.invalid_block");
          blocks.set(block.id, result.value);
        }
        const scene = Object.freeze({
          graph,
          blocks,
          connections: new Map(
            graph.edges.map((edge) => [
              `${edge.fromBlockId}:${edge.fromPortId}`,
              edge.toBlockId,
            ]),
          ),
        });
        compiled.set(sceneId, scene);
        return scene;
      },
    }),
  };
}
