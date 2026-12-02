import { describe, it, expect } from "vitest";
import { linearStory } from "@/core/testing/story";
import { draftSchema } from "@/domains/stories/model/schema";
import {
  playerSourceSchema,
  phoneAppDiagnostics,
} from "@/domains/player/model/source";
import { publicationSource, additiveCompatibility } from "./release";
function fixture() {
  const s = linearStory();
  s.metadata.ageRating = "all";
  return draftSchema.parse({
    draftVersion: 1,
    storyId: s.storyId,
    revision: s.draftRevision,
    metadata: s.metadata,
    settings: s.settings,
    entrySceneId: s.entryPoint.sceneId,
    chapters: s.chapters.map(({ id, title, scenes }) => ({
      id,
      title,
      scenes,
    })),
    characters: s.characters,
    conversations: s.conversations,
    variables: s.variables,
    assets: [],
  });
}
describe("release validation", () => {
  it("validates every selected scene, including disconnected content that a private preview omits", () => {
    const draft = fixture(),
      chapter = draft.chapters[0]!;
    chapter.scenes.push({
      id: "empty",
      title: "Unfinished",
      graph: { sceneId: "empty", entryBlockId: null, blocks: [], edges: [] },
    });
    const result = publicationSource(draft, [chapter.id]);
    expect(result.source).toBeNull();
    expect(result.diagnostics.map((d) => d.code)).toContain(
      "publication.scene_entry_required",
    );
  });
  it("requires age, synopsis and complete block configuration", () => {
    const draft = fixture();
    draft.metadata.ageRating = "unrated";
    draft.metadata.synopsis = "";
    draft.chapters[0]!.scenes[0]!.graph.blocks[0]!.draft = true;
    expect(
      publicationSource(
        draft,
        draft.chapters.map((c) => c.id),
      ).diagnostics.map((d) => d.code),
    ).toEqual(
      expect.arrayContaining([
        "publication.age_required",
        "publication.synopsis_required",
        "studio.block_incomplete",
      ]),
    );
  });
  it("publishes a selected chapter without exposing unfinished later chapters", () => {
    const draft = fixture();
    draft.chapters.push({ id: "later", title: "Later", scenes: [] });
    const result = publicationSource(draft, [draft.chapters[0]!.id]);
    expect(result.source?.story.chapters).toHaveLength(1);
    expect(publicationSource(draft, ["missing"]).source).toBeNull();
  });
  it("allows additions while rejecting edits to historical graphs or definitions", () => {
    const draft = fixture(),
      source = publicationSource(draft, [draft.chapters[0]!.id]).source!;
    expect(source).not.toBeNull();
    const next = playerSourceSchema.parse(source);
    next.story.draftRevision++;
    next.story.metadata.title = "New title";
    expect(additiveCompatibility(source, next)).toBe(true);
    next.story.chapters[0]!.scenes[0]!.graph.blocks[0]!.config = {
      invalid: true,
    };
    expect(additiveCompatibility(source, next)).toBe(false);
  });
});

it("rejects messages in selected future chapters when their phone app is disabled", () => {
  const draft = fixture(),
    first = draft.chapters[0]!,
    later = structuredClone(first);
  later.id = "later";
  later.scenes[0]!.id = "later-scene";
  later.scenes[0]!.graph.sceneId = "later-scene";
  first.scenes[0]!.graph = {
    sceneId: first.scenes[0]!.id,
    entryBlockId: "end",
    blocks: [
      {
        id: "end",
        type: "story.end",
        version: 1,
        config: { endingId: "finished" },
      },
    ],
    edges: [],
  };
  draft.chapters.push(later);
  draft.settings.enabledApps = ["contacts"];
  const result = publicationSource(draft, [first.id, later.id]);
  expect(result.source).toBeNull();
  expect(result.diagnostics.map((d) => d.code)).toContain(
    "phone.messages_required",
  );
});

it("keeps future scripted groups out of a partial release and validates conversation context at continuation targets", () => {
  const draft = fixture();
  const first = draft.chapters[0]!;
  draft.conversations.push({
    id: "later-group",
    title: "Groupe",
    kind: "group",
    participantIds: ["lea", "player"],
  });
  draft.chapters.push({
    id: "later",
    title: "La suite",
    scenes: [
      {
        id: "room",
        title: "Le groupe",
        graph: {
          sceneId: "room",
          entryBlockId: "open",
          blocks: [
            {
              id: "open",
              type: "conversation.start",
              version: 1,
              config: { conversationId: "later-group" },
            },
            {
              id: "greeting",
              type: "message.text",
              version: 1,
              config: { senderId: "lea", text: "Bienvenue" },
            },
            {
              id: "end",
              type: "story.end",
              version: 1,
              config: { endingId: "finished" },
            },
          ],
          edges: [
            {
              id: "l1",
              fromBlockId: "open",
              fromPortId: "next",
              toBlockId: "greeting",
            },
            {
              id: "l2",
              fromBlockId: "greeting",
              fromPortId: "next",
              toBlockId: "end",
            },
          ],
        },
      },
    ],
  });
  expect(
    publicationSource(draft, [first.id]).source?.deferredConversationIds,
  ).toEqual(["later-group"]);
  expect(publicationSource(draft, [first.id, "later"]).source).not.toBeNull();
  const skip = { chapterId: "later", sceneId: "room", blockId: "greeting" };
  const invalid = publicationSource(draft, [first.id, "later"], [skip]);
  expect(invalid.source).toBeNull();
  expect(invalid.diagnostics).toContainEqual(
    expect.objectContaining({
      code: "conversation.scope_ambiguous",
      address: skip,
    }),
  );
  expect(
    publicationSource(
      draft,
      [first.id, "later"],
      [{ ...skip, blockId: "open" }],
    ).source,
  ).not.toBeNull();
  expect(
    phoneAppDiagnostics(["contacts"], [{ type: "conversation.start" }]).map(
      (d) => d.code,
    ),
  ).toContain("phone.messages_required");
});
