import { builtinRegistry } from "@/core/blocks/builtins";
import type { JsonValue } from "@/core/shared/json";
import type { DraftBlock } from "@/domains/stories/model/schema";
import type { StudioScene, StudioGraph } from "./schema";
import { sceneIndex } from "./validation";
/** Empty address fields stay null until selected, so they are never mistaken for destinations. */
export function normalizeBlockConfig(input: JsonValue): JsonValue {
  if (Array.isArray(input)) return input.map(normalizeBlockConfig);
  if (!input || typeof input !== "object") return input;
  const address =
    "chapterId" in input && "sceneId" in input && "blockId" in input;
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      address &&
      ["chapterId", "sceneId", "blockId"].includes(key) &&
      value === ""
        ? null
        : normalizeBlockConfig(value),
    ]),
  );
}
export function configureBlock(
  block: DraftBlock,
  config: JsonValue,
  source: StudioScene,
  graph: StudioGraph,
): DraftBlock {
  const candidate = {
    id: block.id,
    type: block.type,
    version: block.version,
    config: normalizeBlockConfig(config),
  };
  const prepared = builtinRegistry.prepare(candidate);
  const complete =
    prepared.ok &&
    prepared.value.validate({
      address: {
        chapterId: source.chapterId,
        sceneId: source.scene.id,
        blockId: block.id,
      },
      story: sceneIndex(source, graph),
    }).length === 0;
  return complete ? candidate : { ...candidate, draft: true };
}
