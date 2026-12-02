import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
export async function preparePlayerFixture(client, storyId) {
  const loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
  assert.ifError(loaded.error);
  const draft = loaded.data,
    chapter = draft.chapters.find((c) =>
      c.scenes.some((s) => s.id === draft.entrySceneId),
    ),
    scene = chapter.scenes.find((s) => s.id === draft.entrySceneId),
    conversation = draft.conversations.find((c) =>
      c.participantIds.includes(draft.settings.playerCharacterId),
    ),
    sender = conversation.participantIds.find(
      (id) => id !== draft.settings.playerCharacterId,
    ),
    asset = draft.assets.find((a) => a.state === "ready");
  assert.ok(asset);
  const block = (id, type, config) => ({ id, type, version: 1, config });
  const graph = {
    sceneId: scene.id,
    entryBlockId: "greeting",
    blocks: [
      block("greeting", "message.text", {
        conversationId: conversation.id,
        senderId: sender,
        text: "Le quai est désert.",
      }),
      block("wait", "delay", { durationMs: 1200, mode: "elapsed" }),
      block("photo", "message.image", {
        conversationId: conversation.id,
        senderId: sender,
        text: "Regarde cette photo.",
        assetId: asset.id,
        altText: "Une couleur verte",
      }),
      block("reply", "choice", {
        conversationId: conversation.id,
        options: [
          { id: "stay", text: "Je reste avec toi." },
          { id: "leave", text: "Je préfère partir." },
        ],
      }),
      block("stayed", "story.end", { endingId: "stayed" }),
      block("left", "story.end", { endingId: "left" }),
    ],
    edges: [
      {
        id: "one",
        fromBlockId: "greeting",
        fromPortId: "next",
        toBlockId: "wait",
      },
      {
        id: "two",
        fromBlockId: "wait",
        fromPortId: "next",
        toBlockId: "photo",
      },
      {
        id: "three",
        fromBlockId: "photo",
        fromPortId: "next",
        toBlockId: "reply",
      },
      {
        id: "four",
        fromBlockId: "reply",
        fromPortId: "stay",
        toBlockId: "stayed",
      },
      {
        id: "five",
        fromBlockId: "reply",
        fromPortId: "leave",
        toBlockId: "left",
      },
    ],
  };
  const save = await client.rpc("save_studio_scene", {
    p_story_id: storyId,
    p_scene_id: scene.id,
    p_command_id: randomUUID(),
    p_expected_revision: draft.revision,
    p_graph: graph,
    p_layout: { version: 1, nodes: [], viewport: null },
    p_intent_hash: "b".repeat(64),
  });
  assert.ifError(save.error);
  return {
    chapterId: chapter.id,
    sceneId: scene.id,
    revision: save.data.revision,
    storyId,
  };
}
