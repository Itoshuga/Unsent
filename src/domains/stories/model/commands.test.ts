import { describe, expect, it } from "vitest";
import { linearStory, TEST_STORY_ID } from "@/core/testing/story";
import { applyDraftCommand } from "./commands";
import { createDraft } from "./create";
import { diffDraft } from "./patch";
import { draftSchema, type Draft } from "./schema";
import { validateDraft } from "./validation";
import { toNarrativeDocument } from "./narrative";
import type { Result } from "@/core/shared/diagnostics";

const unwrap = <T>(result: Result<T>): T => {
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  return result.value;
};
function fixture(): Draft {
  const story = linearStory();
  return unwrap(
    validateDraft({
      draftVersion: 1,
      storyId: story.storyId,
      revision: 1,
      metadata: story.metadata,
      settings: story.settings,
      entrySceneId: story.entryPoint.sceneId,
      chapters: story.chapters.map(({ id, title, scenes }) => ({
        id,
        title,
        scenes,
      })),
      characters: story.characters,
      conversations: story.conversations,
      variables: [],
      assets: [],
    }),
  );
}
function ids() {
  let count = 0;
  return () => `generated-${++count}`;
}
function run(draft: Draft, command: unknown): Draft {
  return unwrap(applyDraftCommand(draft, command, ids()));
}

describe("author draft boundary", () => {
  it("creates a genuine incomplete draft without inventing playable content", () => {
    const draft = unwrap(
      createDraft(
        {
          storyId: TEST_STORY_ID,
          title: "Mon histoire",
          language: "fr",
          playerName: "Vous",
          chapterTitle: "Premier chapitre",
          sceneTitle: "Première scène",
        },
        ids(),
      ),
    );
    expect(draft.chapters[0]?.scenes[0]?.graph.blocks).toEqual([]);
    expect(toNarrativeDocument(draft).ok).toBe(false);
    expect(draft.characters).toHaveLength(1);
    expect(toNarrativeDocument(fixture()).ok).toBe(true);
  });
  it("writes metadata alone without rewriting any graph and leaves the input immutable", () => {
    const before = fixture();
    const after = run(before, {
      type: "metadata.update",
      metadata: { ...before.metadata, title: "Renommée" },
      entrySceneId: before.entrySceneId,
    });
    const patch = diffDraft(before, after);
    expect(patch.metadata?.title).toBe("Renommée");
    expect(patch.scenes.upsert).toEqual([]);
    expect(patch.chapters.upsert).toEqual([]);
    expect(before.metadata.title).toBe("Signal de nuit");
    expect(Object.isFrozen(after.characters)).toBe(true);
  });
  it("refuses malformed input and references instead of silently coercing them", () => {
    expect(
      applyDraftCommand(
        fixture(),
        { type: "chapter.create", title: " ", extra: true },
        ids(),
      ).ok,
    ).toBe(false);
    const input = draftSchema.parse(fixture());
    input.conversations[0]!.participantIds.push("missing");
    expect(validateDraft(input).ok).toBe(false);
    expect(
      run(fixture(), {
        type: "character.save",
        character: {
          id: "ana",
          displayName: "Ana",
          biography: "Notes",
          fictionalPhone: "0000",
          color: "#123456",
        },
      }).characters,
    ).toHaveLength(3);
  });
});

describe("chapter and scene operations", () => {
  it("creates, renames, reorders and removes chapters with stable IDs", () => {
    let draft = run(fixture(), { type: "chapter.create", title: "Deux" });
    const id = draft.chapters[1]!.id;
    draft = run(draft, { type: "chapter.rename", id, title: "Deux renommé" });
    draft = run(draft, { type: "chapter.move", id, direction: "up" });
    expect(draft.chapters[0]!.id).toBe(id);
    expect(
      applyDraftCommand(
        draft,
        { type: "chapter.move", id, direction: "up" },
        ids(),
      ).ok,
    ).toBe(false);
    draft = run(draft, { type: "chapter.delete", id });
    expect(draft.chapters).toHaveLength(1);
    expect(draft.entrySceneId).toBe("station");
  });
  it("places chapters and scenes at a stable anchor and rejects anchors outside the destination", () => {
    const original = run(fixture(), {
      type: "chapter.create",
      title: "Terminus",
    });
    const other = original.chapters[1]!.id;
    const draft = run(original, {
      type: "scene.create",
      chapterId: other,
      title: "Fin",
    });
    const anchor = draft.chapters[1]!.scenes[0]!.id;
    const move = {
      type: "scene.place",
      id: "station",
      chapterId: other,
      beforeId: anchor,
    };
    const moved = run(draft, move);
    expect(moved.chapters[1]!.scenes.map((scene) => scene.id)).toEqual([
      "station",
      anchor,
    ]);
    expect(moved.entrySceneId).toBe(draft.entrySceneId);
    expect(moved.chapters[1]!.scenes[0]!.graph).toEqual(
      draft.chapters[0]!.scenes[0]!.graph,
    );
    expect(run(moved, move)).toEqual(moved);
    expect(
      applyDraftCommand(draft, { ...move, chapterId: "chapter-1" }, ids()).ok,
    ).toBe(false);
    expect(draft.chapters[0]!.scenes[0]!.id).toBe("station");
    const reordered = run(moved, {
      type: "chapter.place",
      id: other,
      beforeId: "chapter-1",
    });
    expect(reordered.chapters.map((chapter) => chapter.id)).toEqual([
      other,
      "chapter-1",
    ]);
  });
  it("duplicates a chapter with remapped scenes, blocks, edges and scene variables", () => {
    const input = draftSchema.parse(fixture());
    input.variables.push({
      id: "clue",
      name: "Indice",
      scope: "scene",
      ownerId: "station",
      type: "boolean",
      initialValue: false,
    });
    input.chapters[0]!.scenes[0]!.graph.blocks[0] = {
      id: "arrival",
      type: "variable.set",
      version: 1,
      config: {
        reference: { scope: "scene", ownerId: "station", variableId: "clue" },
        value: { kind: "literal", valueType: "boolean", value: true },
      },
    };
    const draft = run(unwrap(validateDraft(input)), {
      type: "chapter.duplicate",
      id: "chapter-1",
      title: "Copie",
    });
    const graph = draft.chapters[1]!.scenes[0]!.graph;
    expect(graph.sceneId).not.toBe("station");
    expect(graph.entryBlockId).not.toBe("arrival");
    expect(graph.edges[0]!.fromBlockId).toBe(graph.entryBlockId);
    expect(graph.blocks[0]!.config).toMatchObject({
      reference: { ownerId: graph.sceneId },
    });
    expect(draft.variables).toHaveLength(2);
    expect(draft.variables[1]!.ownerId).toBe(graph.sceneId);
    expect(draft.conversations).toHaveLength(1);
    expect(toNarrativeDocument(draft).ok).toBe(true);
  });
  it("creates and moves a scene between chapters without changing its ID", () => {
    let draft = run(fixture(), { type: "chapter.create", title: "Deux" });
    const chapterId = draft.chapters[1]!.id;
    draft = run(draft, { type: "scene.create", chapterId, title: "Le toit" });
    const sceneId = draft.chapters[1]!.scenes[0]!.id;
    draft = run(draft, {
      type: "scene.update",
      id: sceneId,
      chapterId: "chapter-1",
      title: "Le toit renommé",
    });
    expect(draft.chapters[1]!.scenes).toEqual([]);
    expect(draft.chapters[0]!.scenes[1]!.id).toBe(sceneId);
    draft = run(draft, { type: "scene.move", id: sceneId, direction: "up" });
    expect(draft.chapters[0]!.scenes[0]!.id).toBe(sceneId);
    draft = run(draft, { type: "scene.delete", id: sceneId });
    expect(draft.chapters[0]!.scenes).toHaveLength(1);
  });
  it("retargets qualified addresses when moving a scene and prevents deleting an incoming target", () => {
    const input = draftSchema.parse(fixture());
    input.chapters.push({
      id: "two",
      title: "Deux",
      scenes: [
        {
          id: "roof",
          title: "Toit",
          graph: {
            sceneId: "roof",
            entryBlockId: "back",
            blocks: [
              {
                id: "back",
                type: "scene.transition",
                version: 1,
                config: {
                  target: {
                    chapterId: "chapter-1",
                    sceneId: "station",
                    blockId: "ending",
                  },
                },
              },
            ],
            edges: [],
          },
        },
      ],
    });
    const before = unwrap(validateDraft(input));
    expect(
      applyDraftCommand(before, { type: "scene.delete", id: "station" }, ids())
        .ok,
    ).toBe(false);
    const moved = run(before, {
      type: "scene.update",
      id: "station",
      chapterId: "two",
      title: "Station",
    });
    expect(moved.chapters[1]!.scenes[0]!.graph.blocks[0]!.config).toMatchObject(
      { target: { chapterId: "two", sceneId: "station", blockId: "ending" } },
    );
  });
});

describe("shared definitions and reference guards", () => {
  it("protects the player and referenced characters/conversations", () => {
    const draft = fixture();
    for (const command of [
      { type: "character.delete", id: "player" },
      { type: "character.delete", id: "lea" },
      { type: "conversation.delete", id: "lea-chat" },
    ])
      expect(applyDraftCommand(draft, command, ids()).ok).toBe(false);
    const created = run(draft, {
      type: "character.save",
      character: { id: "ana", displayName: "Ana" },
    });
    expect(
      run(created, { type: "character.delete", id: "ana" }).characters,
    ).toHaveLength(2);
  });
  it("validates typed variables, unique scopes and conversation participants", () => {
    const variable = {
      id: "trust",
      name: "Confiance",
      type: "integer",
      scope: "global",
      initialValue: 20,
    };
    let draft = run(fixture(), {
      type: "variable.save",
      originalKey: null,
      variable,
    });
    expect(
      applyDraftCommand(
        draft,
        { type: "variable.save", originalKey: null, variable },
        ids(),
      ).ok,
    ).toBe(false);
    expect(
      applyDraftCommand(
        draft,
        {
          type: "variable.save",
          originalKey: "global:trust",
          variable: { ...variable, initialValue: "20" },
        },
        ids(),
      ).ok,
    ).toBe(false);
    draft = run(draft, { type: "variable.delete", key: "global:trust" });
    expect(draft.variables).toEqual([]);
    expect(
      applyDraftCommand(
        draft,
        {
          type: "conversation.save",
          conversation: {
            id: "new",
            title: "Seule",
            kind: "private",
            participantIds: ["player", "missing"],
          },
        },
        ids(),
      ).ok,
    ).toBe(false);
  });
});
