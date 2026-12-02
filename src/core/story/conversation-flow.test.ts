import { expect, it } from "vitest";
import { builtinRegistry } from "../blocks/builtins";
import { linearStory } from "../testing/story";
import { conversationScope } from "./conversation-flow";
import { validateStory } from "./validation";
import type { NarrativeBlock } from "./schema";

function block(
  id: string,
  type: string,
  config: NarrativeBlock["config"] = {},
) {
  return { id, type, config, version: 1 };
}
function edge(from: string, to: string, port = "next") {
  return {
    id: from + "-" + port,
    fromBlockId: from,
    fromPortId: port,
    toBlockId: to,
  };
}
it("propagates openings through branches and cycles; another opening resets the scope", () => {
  const graph = {
    sceneId: "scene",
    entryBlockId: "fork",
    blocks: [
      block("fork", "condition"),
      block("a", "conversation.start", { conversationId: "a" }),
      block("b", "conversation.start", { conversationId: "b" }),
      block("join", "condition"),
      block("again", "conversation.start", { conversationId: "c" }),
      block("reply", "choice"),
    ],
    edges: [
      edge("fork", "a", "true"),
      edge("fork", "b", "false"),
      edge("a", "join"),
      edge("b", "join"),
      edge("join", "again", "true"),
      edge("again", "reply"),
      edge("reply", "join", "back"),
    ],
  };
  expect(new Set(conversationScope(graph, "join").conversationIds)).toEqual(
    new Set(["a", "b", "c"]),
  );
  expect(conversationScope(graph, "reply")).toEqual({
    conversationIds: ["c"],
    unscoped: false,
  });
  expect(conversationScope(graph, "reply", ["reply"])).toEqual({
    conversationIds: ["c"],
    unscoped: true,
  });
  // Explicit messages address a thread without switching subsequent messages.
  const mixed = {
    ...graph,
    blocks: [
      ...graph.blocks,
      block("aside", "message.text", { conversationId: "a" }),
      block("tail", "message.text"),
    ],
    edges: [
      ...graph.edges,
      edge("reply", "aside", "stay"),
      edge("aside", "tail"),
    ],
  };
  expect(conversationScope(mixed, "tail")).toEqual({
    conversationIds: ["c"],
    unscoped: false,
  });
});
it("validates the participant of an inherited message and catches routes bypassing its opening", () => {
  const story = linearStory();
  const graph = story.chapters[0]!.scenes[0]!.graph;
  graph.blocks[0] = {
    id: "arrival",
    version: 1,
    type: "conversation.start",
    config: { conversationId: "lea-chat" },
  };
  graph.blocks[2]!.config = { senderId: "lea", text: "Salut !" };
  expect(validateStory(story, builtinRegistry).ok).toBe(true);
  story.characters.push({ id: "lou", displayName: "Lou" });
  graph.blocks[2]!.config = { senderId: "lou", text: "Salut !" };
  const wrongSender = validateStory(story, builtinRegistry);
  expect(
    wrongSender.ok ? [] : wrongSender.diagnostics.map((d) => d.code),
  ).toContain("message.sender_not_participant");
  graph.blocks[2]!.config = { senderId: "lea", text: "Salut !" };
  const shortcut = validateStory(story, builtinRegistry, [
    { ...story.entryPoint, blockId: "last-message" },
  ]);
  expect(shortcut.ok ? [] : shortcut.diagnostics.map((d) => d.code)).toContain(
    "conversation.scope_ambiguous",
  );
  graph.blocks[0]!.config = { conversationId: "missing" };
  expect(validateStory(story, builtinRegistry).ok).toBe(false);
});
