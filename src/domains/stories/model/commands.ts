import {
  diagnostic,
  NarrativeFault,
  type Result,
} from "@/core/shared/diagnostics";
import { parseData } from "@/core/shared/json";
import { definitionReference, variableKey } from "@/core/story/variables";
import { cloneChapter, cloneScenes, retargetMovedScene } from "./cloning";
import {
  commandSchema,
  draftSchema,
  type Draft,
  type DraftChapter,
  type DraftScene,
  type IdFactory,
} from "./schema";
import { validateDraft } from "./validation";

function requireItem<T>(item: T | undefined): T {
  if (!item) throw new NarrativeFault("draft.not_found");
  return item;
}
function move<T>(items: T[], index: number, direction: "up" | "down"): void {
  const target = index + (direction === "up" ? -1 : 1);
  if (index < 0 || target < 0 || target >= items.length)
    throw new NarrativeFault("draft.boundary");
  const item = items[index]!;
  items[index] = items[target]!;
  items[target] = item;
}
function place<T extends { id: string }>(
  item: T,
  from: T[],
  to: T[],
  beforeId: string | null,
) {
  const next = beforeId
    ? requireItem(to.find((row) => row.id === beforeId))
    : undefined;
  if (next === item) return;
  from.splice(from.indexOf(item), 1);
  to.splice(next ? to.indexOf(next) : to.length, 0, item);
}

export function applyDraftCommand(
  input: Draft,
  rawCommand: unknown,
  id: IdFactory,
): Result<Draft> {
  const parsed = parseData(commandSchema, rawCommand);
  if (!parsed.ok) return parsed;
  const before = validateDraft(input);
  if (!before.ok) return before;
  const draft = draftSchema.parse(before.value);
  const command = parsed.value;
  const chapter = (chapterId: string): DraftChapter =>
    requireItem(draft.chapters.find(({ id }) => id === chapterId));
  const scene = (
    sceneId: string,
  ): { chapter: DraftChapter; scene: DraftScene } => {
    for (const parent of draft.chapters) {
      const found = parent.scenes.find(({ id }) => id === sceneId);
      if (found) return { chapter: parent, scene: found };
    }
    throw new NarrativeFault("draft.not_found");
  };
  try {
    switch (command.type) {
      case "metadata.update":
        draft.metadata = command.metadata;
        draft.entrySceneId = command.entrySceneId;
        break;
      case "settings.update":
        draft.settings = command.settings;
        break;
      case "chapter.create":
        draft.chapters.push({ id: id(), title: command.title, scenes: [] });
        break;
      case "chapter.rename":
      case "chapter.place": {
        const item = chapter(command.id);
        if (command.type === "chapter.rename") item.title = command.title;
        if (command.beforeId !== undefined)
          place(item, draft.chapters, draft.chapters, command.beforeId);
        break;
      }
      case "chapter.move":
        move(
          draft.chapters,
          draft.chapters.indexOf(chapter(command.id)),
          command.direction,
        );
        break;
      case "chapter.duplicate": {
        const original = chapter(command.id);
        draft.chapters.splice(
          draft.chapters.indexOf(original) + 1,
          0,
          cloneChapter(draft, original, command.title, id),
        );
        break;
      }
      case "chapter.delete": {
        const original = chapter(command.id);
        const removed = new Set(original.scenes.map(({ id }) => id));
        draft.chapters.splice(draft.chapters.indexOf(original), 1);
        draft.variables = draft.variables.filter(
          (item) => item.scope !== "scene" || !removed.has(item.ownerId!),
        );
        if (draft.entrySceneId && removed.has(draft.entrySceneId))
          draft.entrySceneId = null;
        break;
      }
      case "scene.create": {
        const sceneId = id();
        chapter(command.chapterId).scenes.push({
          id: sceneId,
          title: command.title,
          graph: { sceneId, entryBlockId: null, blocks: [], edges: [] },
        });
        break;
      }
      case "scene.place":
      case "scene.update": {
        const current = scene(command.id);
        const target = chapter(command.chapterId);
        if (command.type === "scene.update")
          current.scene.title = command.title;
        if (current.chapter !== target || command.beforeId !== undefined)
          place(
            current.scene,
            current.chapter.scenes,
            target.scenes,
            command.beforeId ?? null,
          );
        if (current.chapter.id !== target.id) {
          retargetMovedScene(draft, current.scene, target.id);
        }
        break;
      }
      case "scene.move": {
        const current = scene(command.id);
        move(
          current.chapter.scenes,
          current.chapter.scenes.indexOf(current.scene),
          command.direction,
        );
        break;
      }
      case "scene.duplicate": {
        const current = scene(command.id);
        const cloned = cloneScenes(
          draft,
          [current.scene],
          current.chapter.id,
          id,
        )[0]!;
        cloned.title = command.title;
        current.chapter.scenes.splice(
          current.chapter.scenes.indexOf(current.scene) + 1,
          0,
          cloned,
        );
        break;
      }
      case "scene.delete": {
        const current = scene(command.id);
        current.chapter.scenes.splice(
          current.chapter.scenes.indexOf(current.scene),
          1,
        );
        draft.variables = draft.variables.filter(
          (item) => item.scope !== "scene" || item.ownerId !== command.id,
        );
        if (draft.entrySceneId === command.id) draft.entrySceneId = null;
        break;
      }
      case "character.save": {
        const index = draft.characters.findIndex(
          ({ id }) => id === command.character.id,
        );
        if (index < 0) draft.characters.push(command.character);
        else draft.characters[index] = command.character;
        break;
      }
      case "character.delete": {
        if (draft.settings.playerCharacterId === command.id)
          throw new NarrativeFault("draft.player_protected");
        const index = draft.characters.findIndex(({ id }) => id === command.id);
        if (index < 0) throw new NarrativeFault("draft.not_found");
        draft.characters.splice(index, 1);
        break;
      }
      case "conversation.save": {
        const index = draft.conversations.findIndex(
          ({ id }) => id === command.conversation.id,
        );
        if (index < 0) draft.conversations.push(command.conversation);
        else draft.conversations[index] = command.conversation;
        break;
      }
      case "conversation.delete": {
        const index = draft.conversations.findIndex(
          ({ id }) => id === command.id,
        );
        if (index < 0) throw new NarrativeFault("draft.not_found");
        draft.conversations.splice(index, 1);
        break;
      }
      case "variable.save": {
        const nextKey = variableKey(definitionReference(command.variable));
        const index =
          command.originalKey === null
            ? -1
            : draft.variables.findIndex(
                (item) =>
                  variableKey(definitionReference(item)) ===
                  command.originalKey,
              );
        if (command.originalKey !== null && index < 0)
          throw new NarrativeFault("draft.not_found");
        if (
          draft.variables.some(
            (item, current) =>
              current !== index &&
              variableKey(definitionReference(item)) === nextKey,
          )
        )
          throw new NarrativeFault("draft.duplicate_id");
        if (index < 0) draft.variables.push(command.variable);
        else draft.variables[index] = command.variable;
        break;
      }
      case "variable.delete": {
        const index = draft.variables.findIndex(
          (item) => variableKey(definitionReference(item)) === command.key,
        );
        if (index < 0) throw new NarrativeFault("draft.not_found");
        draft.variables.splice(index, 1);
        break;
      }
    }
    const result = validateDraft(draft);
    return result.ok
      ? result
      : {
          ok: false,
          diagnostics: [
            diagnostic("draft.references_invalid"),
            ...result.diagnostics,
          ],
        };
  } catch (error) {
    if (error instanceof NarrativeFault)
      return { ok: false, diagnostics: [diagnostic(error.code)] };
    throw error;
  }
}
