import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { initialPatch } from "./draft-fixture.mjs";
export async function publicationFixture(
  client,
  title = "Une dernière connexion",
) {
  const id = randomUUID(),
    patch = initialPatch(title);
  patch.metadata.synopsis =
    "Deux réponses, deux chemins. Fiction originale de recette.";
  patch.metadata.ageRating = "all";
  patch.settings.enabledApps = [
    "messages",
    "contacts",
    "notifications",
    "settings",
  ];
  patch.characters.upsert.push({
    id: "noa",
    displayName: "Noa",
    biography: "",
    fictionalPhone: "",
    color: "#386b34",
  });
  patch.conversations.upsert.push({
    id: "chat",
    title: "Noa",
    kind: "private",
    participantIds: ["player", "noa"],
  });
  patch.scenes.upsert[0].graph = {
    sceneId: "scene",
    entryBlockId: "hello",
    blocks: [
      {
        id: "hello",
        type: "message.text",
        version: 1,
        config: {
          conversationId: "chat",
          senderId: "noa",
          text: "Tu es encore là ?",
        },
      },
      {
        id: "choice",
        type: "choice",
        version: 1,
        config: {
          conversationId: "chat",
          options: [
            { id: "yes", text: "Je suis là." },
            { id: "no", text: "Je dois partir." },
          ],
        },
      },
      {
        id: "wait",
        type: "chapter.wait",
        version: 1,
        config: { continuationId: "after-midnight" },
      },
      {
        id: "end",
        type: "story.end",
        version: 1,
        config: { endingId: "left" },
      },
    ],
    edges: [
      {
        id: "one",
        fromBlockId: "hello",
        fromPortId: "next",
        toBlockId: "choice",
      },
      {
        id: "two",
        fromBlockId: "choice",
        fromPortId: "yes",
        toBlockId: "wait",
      },
      {
        id: "three",
        fromBlockId: "choice",
        fromPortId: "no",
        toBlockId: "end",
      },
    ],
  };
  const created = await client.rpc("save_story_draft", {
    p_story_id: id,
    p_command_id: randomUUID(),
    p_expected_revision: 0,
    p_patch: patch,
    p_create: true,
  });
  assert.ifError(created.error);
  const loaded = await client.rpc("load_story_draft", { p_story_id: id });
  assert.ifError(loaded.error);
  return loaded.data;
}
export function sourceForFixture(draft) {
  const first = draft.chapters[0],
    scene = first.scenes[0];
  return {
    characters: draft.characters,
    assets: draft.assets,
    story: {
      formatVersion: "1.0.0",
      storyId: draft.storyId,
      draftRevision: draft.revision,
      metadata: draft.metadata,
      settings: draft.settings,
      characters: draft.characters.map(({ id, displayName }) => ({
        id,
        displayName,
      })),
      conversations: draft.conversations,
      variables: draft.variables,
      assets: [],
      entryPoint: {
        chapterId: first.id,
        sceneId: scene.id,
        blockId: scene.graph.entryBlockId,
      },
      chapters: draft.chapters.map((c, order) => ({ ...c, order })),
    },
  };
}
/** Only synthetic UUIDs allocated by this test are eligible for deletion. */
export async function removePublicationFixtures(stack, ownerIds) {
  for (const id of ownerIds) {
    const result = await stack.admin.auth.admin.getUserById(id);
    assert.ifError(result.error);
    assert.ok(result.data.user.app_metadata.unsent_test_run);
  }
  for (const id of ownerIds)
    assert.ifError(
      (await stack.admin.from("player_runs").delete().eq("owner_id", id)).error,
    );
  for (const id of ownerIds)
    assert.ifError(
      (await stack.admin.from("story_releases").delete().eq("owner_id", id))
        .error,
    );
}
