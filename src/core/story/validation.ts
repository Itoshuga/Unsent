import {
  diagnostic,
  type BlockAddress,
  type Diagnostic,
  type Result,
} from "../shared/diagnostics";
import { freezeData, parseData } from "../shared/json";
import type { BlockRegistry } from "../blocks/contracts";
import {
  storySchema,
  type StoryDocument,
  type StoryIndex,
  type SceneGraph,
} from "./schema";
import { definitionReference, variableKey } from "./variables";

import {
  conversationScope,
  conversationJumpEntries,
  usesInheritedConversation,
  inheritedConversationIssue,
} from "./conversation-flow";

export function indexStory(story: StoryDocument): StoryIndex {
  return {
    playerCharacterId: story.settings.playerCharacterId,
    characters: new Map(story.characters.map((item) => [item.id, item])),
    conversations: new Map(story.conversations.map((item) => [item.id, item])),
    variables: story.variables,
    assets: new Map(story.assets.map((a) => [a.id, a])),

    sceneChapters: new Map(
      story.chapters.flatMap((chapter) =>
        chapter.scenes.map((scene) => [scene.id, chapter.id] as const),
      ),
    ),
    blocksByScene: new Map(
      story.chapters.flatMap((chapter) =>
        chapter.scenes.map(
          (scene) =>
            [
              scene.id,
              new Set(scene.graph.blocks.map((block) => block.id)),
            ] as const,
        ),
      ),
    ),
  };
}

export function validateGraph(
  graph: SceneGraph,
  chapterId: string,
  story: StoryIndex,
  registry: BlockRegistry,
  additionalEntries?: readonly string[],
): Diagnostic[] {
  const issues: Diagnostic[] = [];
  const ids = new Set(graph.blocks.map((block) => block.id));
  if (ids.size !== graph.blocks.length)
    issues.push(diagnostic("graph.duplicate_block"));
  if (!ids.has(graph.entryBlockId))
    issues.push(diagnostic("graph.entry_missing", ["entryBlockId"]));
  const edgeIds = new Set<string>();
  const connections = new Set<string>();
  const outgoing = new Map<string, SceneGraph["edges"][number][]>();
  for (const edge of graph.edges) {
    const outputs = outgoing.get(edge.fromBlockId) ?? [];
    outputs.push(edge);
    outgoing.set(edge.fromBlockId, outputs);
    if (edgeIds.has(edge.id))
      issues.push(diagnostic("graph.duplicate_edge", ["edges", edge.id]));
    edgeIds.add(edge.id);
    if (!ids.has(edge.fromBlockId) || !ids.has(edge.toBlockId))
      issues.push(diagnostic("graph.invalid_connection", ["edges", edge.id]));
    const key = `${edge.fromBlockId}:${edge.fromPortId}`;
    if (connections.has(key))
      issues.push(
        diagnostic("graph.multiple_output_connections", ["edges", edge.id]),
      );
    connections.add(key);
  }
  for (const block of graph.blocks) {
    const address = { chapterId, sceneId: graph.sceneId, blockId: block.id };
    const prepared = registry.prepare(block);
    if (!prepared.ok) {
      issues.push(
        ...prepared.diagnostics.map((issue) => ({
          ...issue,
          address,
          path: ["config", ...issue.path],
        })),
      );
      continue;
    }
    issues.push(
      ...prepared.value.validate({ address, story }).map((issue) => ({
        ...issue,
        address,
        path: ["config", ...issue.path],
      })),
    );
    if (usesInheritedConversation(block)) {
      const issue = inheritedConversationIssue(
        block,
        conversationScope(graph, block.id, additionalEntries),
        story,
      );
      if (issue)
        issues.push({ ...issue, address, path: ["config", ...issue.path] });
    }
    const ports = new Set(prepared.value.ports.map((port) => port.id));
    for (const port of prepared.value.ports)
      if (port.required && !connections.has(`${block.id}:${port.id}`))
        issues.push(
          diagnostic(
            "graph.required_output_missing",
            ["ports", port.id],
            address,
          ),
        );
    for (const edge of outgoing.get(block.id) ?? [])
      if (!ports.has(edge.fromPortId))
        issues.push(
          diagnostic("graph.unknown_port", ["edges", edge.id], address),
        );
  }
  return issues;
}

export function validateStory(
  input: unknown,
  registry: BlockRegistry,
  additionalEntryPoints: readonly BlockAddress[] = [],
): Result<{
  readonly story: StoryDocument;
  readonly diagnostics: readonly Diagnostic[];
}> {
  const parsed = parseData(storySchema, input);
  if (!parsed.ok) return parsed;
  const story = freezeData(parsed.value);
  const index = indexStory(story);
  const issues: Diagnostic[] = [];
  const unique = (values: readonly string[], code: string) => {
    if (new Set(values).size !== values.length) issues.push(diagnostic(code));
  };
  unique(
    story.characters.map((item) => item.id),
    "story.duplicate_character",
  );
  unique(
    story.conversations.map((item) => item.id),
    "story.duplicate_conversation",
  );
  unique(
    story.assets.map((item) => item.id),
    "story.duplicate_asset",
  );
  unique(
    story.variables.map((item) => variableKey(definitionReference(item))),
    "story.duplicate_variable",
  );
  unique(
    story.chapters.map((item) => item.id),
    "story.duplicate_chapter",
  );
  unique(
    story.chapters.flatMap((item) => item.scenes.map((scene) => scene.id)),
    "story.duplicate_scene",
  );
  if (!index.characters.has(story.settings.playerCharacterId))
    issues.push(
      diagnostic("story.player_missing", ["settings", "playerCharacterId"]),
    );
  const assets = new Set(story.assets.map((asset) => asset.id));
  if (story.metadata.coverAssetId && !assets.has(story.metadata.coverAssetId))
    issues.push(diagnostic("asset.missing", ["metadata", "coverAssetId"]));
  for (const character of story.characters)
    if (character.avatarAssetId && !assets.has(character.avatarAssetId))
      issues.push(
        diagnostic("asset.missing", [
          "characters",
          character.id,
          "avatarAssetId",
        ]),
      );
  for (const conversation of story.conversations) {
    unique(conversation.participantIds, "conversation.duplicate_participant");
    for (const id of conversation.participantIds)
      if (!index.characters.has(id))
        issues.push(
          diagnostic("conversation.character_missing", [
            "conversations",
            conversation.id,
          ]),
        );
    if (
      conversation.kind === "private" &&
      conversation.participantIds.length !== 2
    )
      issues.push(
        diagnostic("conversation.invalid_private_participants", [
          "conversations",
          conversation.id,
        ]),
      );
  }
  for (const variable of story.variables) {
    if (
      variable.scope === "character" &&
      (!variable.ownerId || !index.characters.has(variable.ownerId))
    )
      issues.push(
        diagnostic("variable.owner_missing", ["variables", variable.id]),
      );
    if (
      variable.scope === "scene" &&
      (!variable.ownerId || !index.sceneChapters.has(variable.ownerId))
    )
      issues.push(
        diagnostic("variable.owner_missing", ["variables", variable.id]),
      );
  }
  if (
    index.sceneChapters.get(story.entryPoint.sceneId) !==
      story.entryPoint.chapterId ||
    !index.blocksByScene
      .get(story.entryPoint.sceneId)
      ?.has(story.entryPoint.blockId)
  )
    issues.push(diagnostic("story.entry_missing", ["entryPoint"]));
  const jumpEntries = conversationJumpEntries(
    story.chapters.flatMap((chapter) =>
      chapter.scenes.map((scene) => scene.graph),
    ),
    [story.entryPoint, ...additionalEntryPoints],
  );
  for (const chapter of story.chapters)
    for (const scene of chapter.scenes) {
      if (scene.graph.sceneId !== scene.id)
        issues.push(
          diagnostic("graph.scene_mismatch", [
            "chapters",
            chapter.id,
            "scenes",
            scene.id,
          ]),
        );
      issues.push(
        ...validateGraph(
          scene.graph,
          chapter.id,
          index,
          registry,
          jumpEntries.get(scene.id),
        ),
      );
    }
  return issues.some((issue) => issue.severity === "error")
    ? { ok: false, diagnostics: issues }
    : { ok: true, value: { story, diagnostics: issues } };
}
