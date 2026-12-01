import type { JsonValue } from "@/core/shared/json";
import type {
  DraftChapter,
  DraftScene,
  IdFactory,
  MutableDraft,
} from "./schema";

interface SceneMapping {
  readonly chapterId: string;
  readonly sceneId: string;
  readonly blocks: ReadonlyMap<string, string>;
}

// Runtime references use qualified addresses and structured variable operands.
// Text is never searched/replaced. Current v1 modules share these data contracts.
export function remapReferences(
  value: JsonValue,
  scenes: ReadonlyMap<string, SceneMapping>,
): JsonValue {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value))
    return value.map((item) => remapReferences(item, scenes));
  const mapped: { [key: string]: JsonValue } = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      remapReferences(item, scenes),
    ]),
  );
  if (value.scope === "scene" && typeof value.ownerId === "string") {
    const target = scenes.get(value.ownerId);
    if (target) mapped.ownerId = target.sceneId;
  }
  if (
    typeof value.chapterId === "string" &&
    typeof value.sceneId === "string" &&
    typeof value.blockId === "string"
  ) {
    const target = scenes.get(value.sceneId);
    if (target) {
      mapped.chapterId = target.chapterId;
      mapped.sceneId = target.sceneId;
      mapped.blockId = target.blocks.get(value.blockId) ?? value.blockId;
    }
  }
  return mapped;
}

export function cloneScenes(
  draft: MutableDraft,
  originals: readonly DraftScene[],
  targetChapterId: string,
  id: IdFactory,
): DraftScene[] {
  const mappings = new Map(
    originals.map((scene) => [
      scene.id,
      {
        chapterId: targetChapterId,
        sceneId: id(),
        blocks: new Map(scene.graph.blocks.map((block) => [block.id, id()])),
      },
    ]),
  );
  const clones = originals.map((scene) => {
    const mapped = mappings.get(scene.id)!;
    return {
      ...scene,
      id: mapped.sceneId,
      graph: {
        sceneId: mapped.sceneId,
        entryBlockId: scene.graph.entryBlockId
          ? mapped.blocks.get(scene.graph.entryBlockId)!
          : null,
        blocks: scene.graph.blocks.map((block) => ({
          ...block,
          id: mapped.blocks.get(block.id)!,
          config: remapReferences(block.config, mappings),
        })),
        edges: scene.graph.edges.map((edge) => ({
          ...edge,
          id: id(),
          fromBlockId: mapped.blocks.get(edge.fromBlockId)!,
          toBlockId: mapped.blocks.get(edge.toBlockId)!,
        })),
      },
    };
  });
  const locals = draft.variables.filter(
    (variable) =>
      variable.scope === "scene" &&
      variable.ownerId &&
      mappings.has(variable.ownerId),
  );
  for (const variable of locals)
    draft.variables.push({
      ...variable,
      ownerId: mappings.get(variable.ownerId!)!.sceneId,
    });
  return clones;
}

export function cloneChapter(
  draft: MutableDraft,
  chapter: DraftChapter,
  title: string,
  id: IdFactory,
): DraftChapter {
  const chapterId = id();
  return {
    id: chapterId,
    title,
    scenes: cloneScenes(draft, chapter.scenes, chapterId, id),
  };
}

export function retargetMovedScene(
  draft: MutableDraft,
  scene: DraftScene,
  chapterId: string,
): void {
  const mapping = new Map([
    [
      scene.id,
      {
        chapterId,
        sceneId: scene.id,
        blocks: new Map(
          scene.graph.blocks.map((block) => [block.id, block.id]),
        ),
      },
    ],
  ]);
  for (const chapter of draft.chapters)
    for (const current of chapter.scenes)
      for (const block of current.graph.blocks)
        block.config = remapReferences(block.config, mapping);
}
