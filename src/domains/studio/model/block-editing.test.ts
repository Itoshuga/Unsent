import { writeMessages } from "./writing";
import { expect, it } from "vitest";
import { createDraft } from "@/domains/stories/model/create";
import { sourceFromDraft } from "@/domains/player/model/source";
import { studioSceneFromDraft } from "./from-draft";
import { validateSceneDocument } from "./validation";
import { applyStudioCommand, ports } from "./commands";
import { copyBlocks, pasteBlocks } from "./clipboard";
import { configureBlock, normalizeBlockConfig } from "./block-editing";
function fixture() {
  let i = 0;
  const result = createDraft(
    {
      storyId: "f856eff0-81d4-47b6-883e-29b49e847102",
      title: "World",
      language: "fr",
      playerName: "Player",
      chapterTitle: "Chapter",
      sceneTitle: "Scene",
    },
    () => `id-${++i}`,
  );
  if (!result.ok) throw Error("fixture");
  const draft = result.value,
    source = studioSceneFromDraft(draft, draft.chapters[0]!.scenes[0]!.id);
  return {
    draft,
    source,
    document: { graph: source.scene.graph, layout: source.layout },
  };
}
it("persists an explicitly unfinished message, preserves its ports and clipboard, and refuses to play it", () => {
  const { draft, source, document } = fixture();
  const block = configureBlock(
    { id: "message", type: "message.text", version: 1, config: {} },
    { conversationId: "", senderId: "", text: "" },
    source,
    document.graph,
  );
  expect(block.draft).toBe(true);
  expect(ports(block)).toEqual([{ id: "next", required: true }]);
  const added = applyStudioCommand(
    document,
    { type: "block.add", block, position: { id: block.id, x: 10, y: 20 } },
    source,
    () => "edge",
  );
  expect(added.ok).toBe(true);
  if (!added.ok) return;
  expect(
    pasteBlocks(
      added.value,
      copyBlocks(added.value, source, [block.id]),
      source,
      () => "copy",
    ).ok,
  ).toBe(true);
  const play = sourceFromDraft({
    ...draft,
    chapters: draft.chapters.map((c) => ({
      ...c,
      scenes: c.scenes.map((s) => ({ ...s, graph: added.value.graph })),
    })),
  });
  expect(play.ok).toBe(false);
  if (!play.ok)
    expect(play.diagnostics[0]?.code).toBe("studio.block_incomplete");
  expect(
    validateSceneDocument(
      {
        ...added.value,
        graph: {
          ...added.value.graph,
          blocks: [
            {
              id: block.id,
              type: block.type,
              version: 1,
              config: block.config,
            },
          ],
        },
      },
      source,
    ).ok,
  ).toBe(false);
});
it("keeps filled references and supported ports protected even for unfinished blocks", () => {
  const { source, document } = fixture();
  const block = {
    id: "message",
    type: "message.text",
    version: 1,
    draft: true as const,
    config: { conversationId: "missing", senderId: "", text: "" },
  };
  expect(
    validateSceneDocument(
      { ...document, graph: { ...document.graph, blocks: [block] } },
      source,
    ).ok,
  ).toBe(false);
  expect(
    validateSceneDocument(
      {
        ...document,
        graph: {
          ...document.graph,
          blocks: [{ ...block, type: "unknown", config: {} }],
        },
      },
      source,
    ).ok,
  ).toBe(false);
  const choice = {
    ...block,
    type: "choice",
    config: {
      options: [
        { id: "yes", text: "" },
        { id: "no", text: "" },
      ],
    },
  };
  expect(ports(choice).map((p) => p.id)).toEqual(["yes", "no"]);
  expect(
    validateSceneDocument(
      {
        ...document,
        graph: {
          ...document.graph,
          blocks: [choice],
          edges: [
            {
              id: "edge",
              fromBlockId: choice.id,
              toBlockId: choice.id,
              fromPortId: "missing",
            },
          ],
        },
      },
      source,
    ).ok,
  ).toBe(false);
});
it("marks a complete configuration ready and leaves partial transition addresses unresolvable", () => {
  const { source, document } = fixture();
  const ready = configureBlock(
    { id: "delay", type: "delay", version: 1, draft: true, config: {} },
    { durationMs: 1000, mode: "active" },
    source,
    document.graph,
  );
  expect(ready.draft).toBeUndefined();
  expect(
    normalizeBlockConfig({
      target: { chapterId: "chapter", sceneId: "", blockId: "" },
    }),
  ).toEqual({ target: { chapterId: "chapter", sceneId: null, blockId: null } });
});
it("inserts before the entry without losing the previous path", () => {
  const { source, document } = fixture();
  const a = {
    id: "a",
    type: "delay",
    version: 1,
    config: { durationMs: 1, mode: "active" },
  };
  const first = applyStudioCommand(
    document,
    { type: "block.add", block: a, position: { id: "a", x: 0, y: 0 } },
    source,
    () => "edge",
  );
  if (!first.ok) throw Error("fixture");
  const inserted = applyStudioCommand(
    first.value,
    {
      type: "block.add",
      block: { ...a, id: "b" },
      position: { id: "b", x: 1, y: 1 },
      before: { blockId: "a" },
    },
    source,
    () => "new-edge",
  );
  expect(inserted.ok).toBe(true);
  if (!inserted.ok) return;
  expect(inserted.value.graph.entryBlockId).toBe("b");
  expect(inserted.value.graph.edges[0]).toMatchObject({
    fromBlockId: "b",
    toBlockId: "a",
  });
});

it("keeps authored messages while reconnecting a conversation and rejects an out-of-thread quick writer", () => {
  const { source } = fixture();
  const player = source.context.characters[0]!;
  const current: typeof source = {
    ...source,
    context: {
      ...source.context,
      characters: [
        player,
        { ...player, id: "emma", displayName: "Emma" },
        { ...player, id: "yan", displayName: "Yan" },
      ],
      conversations: [
        {
          id: "x",
          kind: "private",
          title: "Emma",
          participantIds: [player.id, "emma"],
        },
        {
          id: "y",
          kind: "private",
          title: "Yan",
          participantIds: [player.id, "yan"],
        },
      ],
    },
  };
  const opener = {
    id: "start",
    type: "conversation.start",
    version: 1,
    config: { conversationId: "x" },
  };
  const graph = {
    ...source.scene.graph,
    entryBlockId: "start",
    blocks: [opener],
    edges: [],
  };
  const doc = { graph, layout: source.layout };
  const input = {
    text: "Un\nDeux",
    batch: true,
    senderId: "emma",
    after: { blockId: "start", portId: "next" },
  };
  const createId = () => crypto.randomUUID();
  expect(
    writeMessages(doc, current, { ...input, senderId: "yan" }, createId).ok,
  ).toBe(false);
  const written = writeMessages(doc, current, input, createId);
  if (!written.ok) throw Error("Writing after a conversation start failed.");
  const messages = written.value.graph.blocks.slice(1);
  expect(messages).toHaveLength(2);
  expect(messages.map((block) => block.config)).toEqual([
    { text: "Un", senderId: "emma" },
    { text: "Deux", senderId: "emma" },
  ]);
  expect(messages.every((block) => !block.draft)).toBe(true);
  const switched = applyStudioCommand(
    written.value,
    {
      type: "block.update",
      block: { ...opener, config: { conversationId: "y" } },
    },
    current,
    createId,
  );
  if (!switched.ok)
    throw Error("Changing the conversation lost editable messages.");
  expect(
    switched.value.graph.blocks.slice(1).every((block) => block.draft),
  ).toBe(true);
  const restored = applyStudioCommand(
    switched.value,
    { type: "block.update", block: opener },
    current,
    createId,
  );
  if (!restored.ok) throw Error("Could not restore the first conversation.");
  expect(restored.value.graph.blocks.slice(1)).toEqual(messages);
});
