import {
  diagnostic,
  type Diagnostic,
  type BlockAddress,
} from "../shared/diagnostics";
import type { NarrativeBlock, SceneGraph, StoryIndex } from "./schema";

type ConversationGraph = Pick<SceneGraph, "sceneId" | "blocks" | "edges"> & {
  readonly entryBlockId: string | null;
};
export interface ConversationScope {
  readonly conversationIds: readonly string[];
  readonly unscoped: boolean;
}

const noConversation: ConversationScope = {
  conversationIds: [],
  unscoped: true,
};
const noExtraEntries: readonly string[] = [];
const cache = new WeakMap<
  ConversationGraph,
  WeakMap<readonly string[], ReadonlyMap<string, ConversationScope>>
>();

function fields(block: NarrativeBlock) {
  const value = block.config;
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : {};
}

export function usesInheritedConversation(block: NarrativeBlock): boolean {
  return (
    (block.type === "message.text" ||
      block.type === "message.image" ||
      block.type === "choice") &&
    !Object.hasOwn(fields(block), "conversationId")
  );
}

/** A jump can enter a scene at any block, bypassing its normal opening. */
export function conversationJumpEntries(
  graphs: readonly ConversationGraph[],
  additionalEntryPoints: readonly BlockAddress[] = [],
) {
  const entries = new Map<string, string[]>();
  function add(sceneId: string, blockId: string) {
    const incoming = entries.get(sceneId);
    if (incoming) incoming.push(blockId);
    else entries.set(sceneId, [blockId]);
  }
  for (const graph of graphs) {
    for (const block of graph.blocks) {
      if (block.type !== "scene.transition") continue;
      const target = fields(block).target;
      if (
        !target ||
        typeof target !== "object" ||
        !("sceneId" in target) ||
        typeof target.sceneId !== "string" ||
        !("blockId" in target) ||
        typeof target.blockId !== "string"
      )
        continue;
      add(target.sceneId, target.blockId);
    }
  }
  for (const entry of additionalEntryPoints) add(entry.sceneId, entry.blockId);
  return entries;
}

function merge(
  existing: ConversationScope | undefined,
  incoming: ConversationScope,
): ConversationScope {
  if (!existing || existing === incoming) return incoming;
  const unscoped = existing.unscoped || incoming.unscoped;
  const extra = incoming.conversationIds.filter(
    (id) => !existing.conversationIds.includes(id),
  );
  if (!extra.length && unscoped === existing.unscoped) return existing;
  return {
    conversationIds: extra.length
      ? [...existing.conversationIds, ...extra]
      : existing.conversationIds,
    unscoped,
  };
}

function indexScopes(
  graph: ConversationGraph,
  additionalEntries: readonly string[],
) {
  const successors = new Map<string, string[]>();
  const hasPredecessor = new Set<string>();
  for (const edge of graph.edges) {
    const next = successors.get(edge.fromBlockId);
    if (next) next.push(edge.toBlockId);
    else successors.set(edge.fromBlockId, [edge.toBlockId]);
    hasPredecessor.add(edge.toBlockId);
  }
  const openings = new Map<string, ConversationScope>();
  const scopes = new Map<string, ConversationScope>();
  const pending = new Set<string>();
  for (const block of graph.blocks) {
    if (block.type === "conversation.start") {
      const id = fields(block).conversationId;
      openings.set(
        block.id,
        typeof id === "string" && id.length
          ? { conversationIds: [id], unscoped: false }
          : noConversation,
      );
      pending.add(block.id);
    }
    if (!hasPredecessor.has(block.id) || block.id === graph.entryBlockId) {
      scopes.set(block.id, noConversation);
      pending.add(block.id);
    }
  }
  for (const id of [
    ...additionalEntries,
    ...(conversationJumpEntries([graph]).get(graph.sceneId) ?? []),
  ]) {
    scopes.set(id, noConversation);
    pending.add(id);
  }
  // Propagate to a fixed point, including back edges. An opening always replaces its input.
  for (const id of pending) {
    pending.delete(id);
    const outgoing = openings.get(id) ?? scopes.get(id)!;
    for (const next of successors.get(id) ?? []) {
      const previous = scopes.get(next);
      const combined = merge(previous, outgoing);
      if (combined !== previous) {
        scopes.set(next, combined);
        if (!openings.has(next)) pending.add(next);
      }
    }
  }
  return scopes;
}

/** Context on arrival at this block. Graphs and their entry arrays are immutable snapshots. */
export function conversationScope(
  graph: ConversationGraph,
  blockId: string,
  additionalEntries: readonly string[] = noExtraEntries,
): ConversationScope {
  let indexes = cache.get(graph);
  if (!indexes) {
    indexes = new WeakMap();
    cache.set(graph, indexes);
  }
  let scopes = indexes.get(additionalEntries);
  if (!scopes) {
    scopes = indexScopes(graph, additionalEntries);
    indexes.set(additionalEntries, scopes);
  }
  return scopes.get(blockId) ?? noConversation;
}

export function inheritedConversationIssue(
  block: NarrativeBlock,
  scope: ConversationScope,
  story: Pick<StoryIndex, "conversations" | "playerCharacterId">,
): Diagnostic | undefined {
  if (!usesInheritedConversation(block)) return;
  if (
    scope.conversationIds.length > 1 ||
    (scope.unscoped && scope.conversationIds.length)
  )
    return diagnostic("conversation.scope_ambiguous", ["conversationId"]);
  const id = scope.conversationIds[0];
  if (!id) return diagnostic("conversation.start_required", ["conversationId"]);
  const conversation = story.conversations.get(id);
  if (!conversation)
    return diagnostic("conversation.missing", ["conversationId"]);
  const sender =
    block.type === "choice" ? story.playerCharacterId : fields(block).senderId;
  if (
    typeof sender === "string" &&
    !conversation.participantIds.includes(sender)
  )
    return block.type === "choice"
      ? diagnostic("choice.player_not_participant", ["conversationId"])
      : diagnostic("message.sender_not_participant", ["senderId"]);
}
