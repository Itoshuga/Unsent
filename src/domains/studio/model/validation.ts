import type { StoryIndex } from "@/core/story/schema";
import { diagnostic, type Result } from "@/core/shared/diagnostics";
import { freezeData, parseData } from "@/core/shared/json";
import { validateDraftGraph } from "@/domains/stories/model/graph-validation";
import {
  sceneDocumentSchema,
  type SceneDocument,
  type StudioScene,
} from "./schema";
export function sceneIndex(
  source: StudioScene,
  graph: SceneDocument["graph"],
): StoryIndex {
  const scenes = source.context.chapters.flatMap((c) =>
    c.scenes.map((s) => ({ chapterId: c.id, ...s })),
  );
  return {
    playerCharacterId: source.context.settings.playerCharacterId,
    characters: new Map(source.context.characters.map((c) => [c.id, c])),
    conversations: new Map(source.context.conversations.map((c) => [c.id, c])),
    variables: source.context.variables,
    assets: new Map(
      source.context.assets
        .filter((a) => a.state === "ready")
        .map((a) => [a.id, a]),
    ),

    sceneChapters: new Map(scenes.map((s) => [s.id, s.chapterId])),
    blocksByScene: new Map(
      scenes.map((s) => [
        s.id,
        new Set(
          s.id === graph.sceneId ? graph.blocks.map((b) => b.id) : s.blockIds,
        ),
      ]),
    ),
  };
}
export function validateSceneDocument(
  input: unknown,
  source: StudioScene,
): Result<SceneDocument> {
  const parsed = parseData(sceneDocumentSchema, input);
  if (!parsed.ok) return parsed;
  const document = freezeData(parsed.value),
    ids = new Set(document.graph.blocks.map((b) => b.id));
  const issues = validateDraftGraph(
    document.graph,
    source.chapterId,
    source.scene.id,
    sceneIndex(source, document.graph),
  );
  if (source.incomingBlockIds.some((id) => !ids.has(id)))
    issues.push(diagnostic("studio.incoming_reference"));
  if (
    new Set(document.layout.nodes.map((n) => n.id)).size !==
      document.layout.nodes.length ||
    document.layout.nodes.some((n) => !ids.has(n.id))
  )
    issues.push(diagnostic("studio.layout_invalid"));
  return issues.length
    ? { ok: false, diagnostics: issues }
    : { ok: true, value: document };
}
