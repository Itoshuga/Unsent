import { canonicalJson } from "@/core/shared/json";
import { definitionReference, variableKey } from "@/core/story/variables";
import type { Draft } from "./schema";

function changes<T>(
  before: readonly T[],
  after: readonly T[],
  key: (value: T) => string,
) {
  const original = new Map(before.map((value) => [key(value), value]));
  const current = new Map(after.map((value) => [key(value), value]));
  return {
    remove: [...original.keys()].filter((id) => !current.has(id)),
    upsert: after.filter(
      (value) =>
        !original.has(key(value)) ||
        canonicalJson(original.get(key(value))) !== canonicalJson(value),
    ),
  };
}
const chapters = (draft: Draft) =>
  draft.chapters.map(({ id, title }, position) => ({ id, title, position }));
const scenes = (draft: Draft) =>
  draft.chapters.flatMap((chapter) =>
    chapter.scenes.map((scene, position) => ({
      ...scene,
      chapterId: chapter.id,
      position,
    })),
  );
const variables = (draft: Draft) =>
  draft.variables.map((definition) => ({
    key: variableKey(definitionReference(definition)),
    definition,
  }));

// Only changed rows are sent. Renaming a story never rewrites its scene graphs.
export function diffDraft(before: Draft, after: Draft) {
  return {
    ...(canonicalJson(before.metadata) !== canonicalJson(after.metadata)
      ? { metadata: after.metadata }
      : {}),
    ...(canonicalJson(before.settings) !== canonicalJson(after.settings)
      ? { settings: after.settings }
      : {}),
    ...(before.entrySceneId !== after.entrySceneId
      ? { entrySceneId: after.entrySceneId }
      : {}),
    chapters: changes(chapters(before), chapters(after), (item) => item.id),
    scenes: changes(scenes(before), scenes(after), (item) => item.id),
    characters: changes(before.characters, after.characters, (item) => item.id),
    conversations: changes(
      before.conversations,
      after.conversations,
      (item) => item.id,
    ),
    variables: changes(variables(before), variables(after), (item) => item.key),
  };
}
export type DraftPatch = ReturnType<typeof diffDraft>;

export function initialPatch(draft: Draft): DraftPatch {
  return {
    metadata: draft.metadata,
    settings: draft.settings,
    entrySceneId: draft.entrySceneId,
    chapters: { remove: [], upsert: chapters(draft) },
    scenes: { remove: [], upsert: scenes(draft) },
    characters: { remove: [], upsert: [...draft.characters] },
    conversations: { remove: [], upsert: [...draft.conversations] },
    variables: { remove: [], upsert: variables(draft) },
  };
}
