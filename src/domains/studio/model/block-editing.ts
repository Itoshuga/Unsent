import {
  conversationScope,
  inheritedConversationIssue,
  usesInheritedConversation,
} from "@/core/story/conversation-flow";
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
  const story = sceneIndex(source, graph);

  const prepared = builtinRegistry.prepare(candidate);
  const complete =
    prepared.ok &&
    prepared.value.validate({
      address: {
        chapterId: source.chapterId,
        sceneId: source.scene.id,
        blockId: block.id,
      },
      story,
    }).length === 0 &&
    (!usesInheritedConversation(candidate) ||
      !inheritedConversationIssue(
        candidate,
        conversationScope(graph, block.id, source.incomingBlockIds),
        story,
      ));
  return complete ? candidate : { ...candidate, draft: true };
}

/** Rewiring a path can invalidate or complete messages without changing their text or author. */
export function refreshConversationDrafts(
  graph: StudioGraph,
  source: StudioScene,
): StudioGraph {
  if (!graph.blocks.some(usesInheritedConversation)) return graph;
  const story = sceneIndex(source, graph);
  let changed = false;
  const blocks = graph.blocks.map((block) => {
    if (!usesInheritedConversation(block)) return block;
    const scope = conversationScope(graph, block.id, source.incomingBlockIds);
    const issue = inheritedConversationIssue(block, scope, story);
    if (issue && !block.draft) {
      changed = true;
      return { ...block, draft: true as const };
    }
    if (!issue && block.draft) {
      const prepared = builtinRegistry.prepare(block);
      const address = {
        chapterId: source.chapterId,
        sceneId: source.scene.id,
        blockId: block.id,
      };
      if (prepared.ok && !prepared.value.validate({ address, story }).length) {
        changed = true;
        return {
          id: block.id,
          version: block.version,
          type: block.type,
          config: block.config,
        };
      }
    }
    return block;
  });
  return changed ? { ...graph, blocks } : graph;
}
