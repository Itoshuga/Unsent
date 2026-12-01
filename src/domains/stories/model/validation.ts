import { builtinRegistry } from "@/core/blocks/builtins";
import {
  diagnostic,
  type Diagnostic,
  type Result,
} from "@/core/shared/diagnostics";
import { freezeData, parseData } from "@/core/shared/json";
import { definitionReference, variableKey } from "@/core/story/variables";
import type { StoryIndex } from "@/core/story/schema";
import { draftSchema, type Draft } from "./schema";

// Drafts may be empty/unplayable. Integrity (references and ownership scopes)
// remains mandatory; publication completeness belongs to the runtime validator.
export function validateDraft(input: unknown): Result<Draft> {
  const parsed = parseData(draftSchema, input);
  if (!parsed.ok) return parsed;
  const draft = freezeData(parsed.value);
  const issues: Diagnostic[] = [];
  const unique = (values: readonly string[], code: string) => {
    if (new Set(values).size !== values.length) issues.push(diagnostic(code));
  };
  const scenes = draft.chapters.flatMap((chapter) =>
    chapter.scenes.map((scene) => ({ chapter, scene })),
  );
  unique(
    draft.chapters.map(({ id }) => id),
    "draft.duplicate_id",
  );
  unique(
    scenes.map(({ scene }) => scene.id),
    "draft.duplicate_id",
  );
  unique(
    draft.characters.map(({ id }) => id),
    "draft.duplicate_id",
  );
  unique(
    draft.conversations.map(({ id }) => id),
    "draft.duplicate_id",
  );
  unique(
    draft.variables.map((item) => variableKey(definitionReference(item))),
    "draft.duplicate_id",
  );
  unique(
    draft.assets.map(({ id }) => id),
    "draft.duplicate_id",
  );
  const story: StoryIndex = {
    playerCharacterId: draft.settings.playerCharacterId,
    characters: new Map(draft.characters.map((item) => [item.id, item])),
    conversations: new Map(draft.conversations.map((item) => [item.id, item])),
    variables: draft.variables,
    sceneChapters: new Map(
      scenes.map(({ chapter, scene }) => [scene.id, chapter.id]),
    ),
    blocksByScene: new Map(
      scenes.map(({ scene }) => [
        scene.id,
        new Set(scene.graph.blocks.map(({ id }) => id)),
      ]),
    ),
  };
  const readyAssets = new Set(
    draft.assets.filter(({ state }) => state === "ready").map(({ id }) => id),
  );
  if (!story.characters.has(draft.settings.playerCharacterId))
    issues.push(diagnostic("draft.player_missing"));
  if (draft.entrySceneId && !story.sceneChapters.has(draft.entrySceneId))
    issues.push(diagnostic("draft.entry_missing"));
  for (const id of [
    draft.metadata.coverAssetId,
    ...draft.characters.map(({ avatarAssetId }) => avatarAssetId),
  ])
    if (id && !readyAssets.has(id))
      issues.push(diagnostic("draft.asset_missing"));
  for (const conversation of draft.conversations) {
    unique(conversation.participantIds, "draft.duplicate_participant");
    if (conversation.participantIds.some((id) => !story.characters.has(id)))
      issues.push(diagnostic("draft.character_referenced"));
    if (
      conversation.kind === "private" &&
      conversation.participantIds.length !== 2
    )
      issues.push(diagnostic("draft.private_requires_two"));
  }
  for (const variable of draft.variables) {
    if (
      variable.scope === "character" &&
      (!variable.ownerId || !story.characters.has(variable.ownerId))
    )
      issues.push(diagnostic("draft.variable_owner_missing"));
    if (
      variable.scope === "scene" &&
      (!variable.ownerId || !story.sceneChapters.has(variable.ownerId))
    )
      issues.push(diagnostic("draft.variable_owner_missing"));
  }
  for (const { chapter, scene } of scenes) {
    const graph = scene.graph;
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
      graph.sceneId !== scene.id ||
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
        chapterId: chapter.id,
        sceneId: scene.id,
        blockId: block.id,
      };
      const prepared = builtinRegistry.prepare(block);
      if (!prepared.ok)
        issues.push(
          ...prepared.diagnostics.map((issue) => ({ ...issue, address })),
        );
      else {
        issues.push(
          ...prepared.value
            .validate({ address, story })
            .map((issue) => ({ ...issue, address })),
        );
        const ports = new Set(prepared.value.ports.map(({ id }) => id));
        for (const port of edgePorts.get(block.id) ?? [])
          if (!ports.has(port))
            issues.push(diagnostic("draft.graph_invalid", [], address));
      }
    }
  }
  return issues.length
    ? { ok: false, diagnostics: issues }
    : { ok: true, value: draft };
}
