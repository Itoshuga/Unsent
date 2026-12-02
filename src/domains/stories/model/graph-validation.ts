import {
  conversationScope,
  inheritedConversationIssue,
  usesInheritedConversation,
} from "@/core/story/conversation-flow";
import { validDraftReferences } from "./draft-references";
import { builtinRegistry } from "@/core/blocks/builtins";
import { diagnostic, type Diagnostic } from "@/core/shared/diagnostics";
import type { StoryIndex } from "@/core/story/schema";
import type { DeepReadonly } from "@/core/shared/json";
import type { DraftScene } from "./schema";

/** Draft graph integrity without publication completeness or any UI layout. */
export function validateDraftGraph(
  graph: DeepReadonly<DraftScene["graph"]>,
  chapterId: string,
  sceneId: string,
  story: StoryIndex,
): Diagnostic[] {
  const issues: Diagnostic[] = [];
  const unique = (values: readonly string[], code: string) => {
    if (new Set(values).size !== values.length) issues.push(diagnostic(code));
  };
  const ids = new Set(graph.blocks.map(({ id }) => id));
  unique(
    graph.blocks.map(({ id }) => id),
    "draft.duplicate_id",
  );
  unique(
    graph.edges.map(({ id }) => id),
    "draft.duplicate_id",
  );
  if (
    graph.sceneId !== sceneId ||
    (graph.entryBlockId && !ids.has(graph.entryBlockId))
  )
    issues.push(diagnostic("draft.graph_invalid"));
  const outputs = new Set<string>();
  const edgePorts = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const ports = edgePorts.get(edge.fromBlockId) ?? [];
    ports.push(edge.fromPortId);
    edgePorts.set(edge.fromBlockId, ports);
    const key = `${edge.fromBlockId}:${edge.fromPortId}`;
    if (
      !ids.has(edge.fromBlockId) ||
      !ids.has(edge.toBlockId) ||
      outputs.has(key)
    )
      issues.push(diagnostic("draft.graph_invalid"));
    outputs.add(key);
  }
  for (const block of graph.blocks) {
    const address = {
      chapterId: chapterId,
      sceneId: sceneId,
      blockId: block.id,
    };
    const prepared = builtinRegistry.prepare(block);
    if (block.draft) {
      if (
        !block.config ||
        typeof block.config !== "object" ||
        Array.isArray(block.config) ||
        !validDraftReferences(block.config, story)
      )
        issues.push(diagnostic("draft.references_invalid", [], address));
      if (
        !builtinRegistry.modules.some(
          (m) => m.type === block.type && m.version === block.version,
        )
      )
        issues.push(diagnostic("block.unsupported_version", [], address));
      const ports = new Set(builtinRegistry.draftPorts(block).map((p) => p.id));
      for (const port of edgePorts.get(block.id) ?? [])
        if (!ports.has(port))
          issues.push(diagnostic("draft.graph_invalid", [], address));
    } else if (!prepared.ok)
      issues.push(
        ...prepared.diagnostics.map((issue) => ({ ...issue, address })),
      );
    else {
      issues.push(
        ...prepared.value
          .validate({ address, story })
          .map((issue) => ({ ...issue, address })),
      );
      // Edges may be unfinished in a draft. Protect concrete participant references
      // whenever the incoming path already determines one conversation.
      if (usesInheritedConversation(block)) {
        const scope = conversationScope(graph, block.id);
        if (!scope.unscoped && scope.conversationIds.length === 1) {
          const issue = inheritedConversationIssue(block, scope, story);
          if (issue) issues.push({ ...issue, address });
        }
      }
      const ports = new Set(prepared.value.ports.map(({ id }) => id));
      for (const port of edgePorts.get(block.id) ?? [])
        if (!ports.has(port))
          issues.push(diagnostic("draft.graph_invalid", [], address));
    }
  }
  return issues;
}
