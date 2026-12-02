import { describe, expect, it } from "vitest";
import type { z } from "zod";
import type { blockSchema } from "../story/schema";
import { linearStory } from "../testing/story";
import { command, start, step, testContent, unwrap } from "../testing/runtime";
import { decide } from "./runtime";
import { restoreState } from "./restore";

function conversationStory() {
  const story = linearStory();
  story.characters.push({ id: "ana", displayName: "Ana" });
  story.conversations.push(
    {
      id: "ana-chat",
      title: "Ana",
      kind: "private",
      participantIds: ["ana", "player"],
    },
    {
      id: "group",
      title: "Au terminus",
      kind: "group",
      participantIds: ["lea", "ana", "player"],
    },
  );
  story.assets.push({ id: "map", mimeType: "image/webp" });
  const graph = story.chapters[0]!.scenes[0]!.graph;
  function block(
    id: string,
    type: string,
    config: z.infer<typeof blockSchema>["config"],
  ) {
    return { id, type, config, version: 1 };
  }
  graph.blocks = [
    block("arrival", "conversation.start", { conversationId: "lea-chat" }),
    ...Array.from({ length: 12 }, (_, index) =>
      block("lea-" + index, "message.text", {
        senderId: "lea",
        text: `Message ${index + 1}`,
      }),
    ),
    block("meet-ana", "conversation.start", { conversationId: "ana-chat" }),
    block("ana-news", "message.text", {
      senderId: "ana",
      text: "Je vais créer un groupe.",
    }),
    block("meet-group", "conversation.start", { conversationId: "group" }),
    block("picture", "message.image", {
      senderId: "lea",
      assetId: "map",
      altText: "Plan du terminus",
      text: "Le plan",
    }),
    block("private-aside", "message.text", {
      conversationId: "lea-chat",
      senderId: "lea",
      text: "Entre nous.",
    }),
    block("answer-group", "choice", {
      options: [{ id: "go", text: "J’arrive." }],
    }),
    block("return", "conversation.start", { conversationId: "lea-chat" }),
    block("ending", "story.end", { endingId: "met" }),
  ];
  graph.edges = graph.blocks.slice(0, -1).map((current, i) => ({
    id: `edge-${i}`,
    fromBlockId: current.id,
    fromPortId: current.type === "choice" ? "go" : "next",
    toBlockId: graph.blocks[i + 1]!.id,
  }));
  return story;
}

describe("conversation.start", () => {
  it("preserves three independent threads, resolves inherited senders and replies, and restores every step", () => {
    const content = testContent(conversationStory());
    let state = start(content);
    const opened: string[] = [];
    while (state.status !== "completed") {
      const fields = state.wait
        ? { type: "choose", waitId: state.wait.id, optionId: "go" }
        : {};
      const action = command(state, fields);
      const next = step(content, state, fields);
      expect(next.state.status).not.toBe("error");
      expect(decide(next.state, action, content).kind).toBe("duplicate");
      for (const { payload } of next.events) {
        if (payload.type === "conversation.opened") {
          opened.push(payload.conversationId);
          if (payload.conversationId === "ana-chat")
            expect(next.state.conversations["lea-chat"]).toHaveLength(12);
        }
      }
      if (next.state.wait?.instruction.kind === "choice")
        expect(next.state.wait.instruction.conversationId).toBe("group");
      state = unwrap(
        restoreState(JSON.parse(JSON.stringify(next.state)), content),
      );
      expect(state).toEqual(next.state);
    }
    expect(opened).toEqual(["lea-chat", "ana-chat", "group", "lea-chat"]);
    expect(state.openedConversationIds).toEqual([
      "lea-chat",
      "ana-chat",
      "group",
    ]);
    expect(state.activeConversationId).toBe("lea-chat");
    expect(state.conversations["lea-chat"]).toHaveLength(13);
    expect(state.conversations["ana-chat"]).toHaveLength(1);
    expect(state.conversations.group?.map((m) => m.senderId)).toEqual([
      "lea",
      "player",
    ]);
    expect(state.conversations.group?.[0]?.attachment?.assetId).toBe("map");
  });
  it("retains opened threads but clears the inherited addressee at scene transitions", () => {
    const story = linearStory();
    const chapter = story.chapters[0]!,
      graph = chapter.scenes[0]!.graph;
    const jump = { chapterId: chapter.id, sceneId: "roof", blockId: "finish" };
    graph.blocks = [
      {
        id: "arrival",
        type: "conversation.start",
        version: 1,
        config: { conversationId: "lea-chat" },
      },
      {
        id: "leave",
        type: "scene.transition",
        version: 1,
        config: { target: jump },
      },
    ];
    graph.edges = [
      {
        id: "next",
        fromBlockId: "arrival",
        fromPortId: "next",
        toBlockId: "leave",
      },
    ];
    chapter.scenes.push({
      id: "roof",
      title: "Le toit",
      graph: {
        sceneId: "roof",
        entryBlockId: "finish",
        blocks: [
          {
            id: "finish",
            type: "story.end",
            version: 1,
            config: { endingId: "done" },
          },
        ],
        edges: [],
      },
    });
    const content = testContent(story);
    const opened = step(content, start(content)).state;
    const transferred = step(content, opened).state;
    expect(transferred.cursor).toEqual(jump);
    expect(transferred.openedConversationIds).toEqual(["lea-chat"]);
    expect(transferred.activeConversationId).toBeNull();
    expect(unwrap(restoreState(transferred, content))).toEqual(transferred);
  });
  it("restores older checkpoints and rejects inconsistent conversation context", () => {
    const legacy = testContent();
    const state = step(legacy, start(legacy)).state;
    const { openedConversationIds, activeConversationId, ...checkpoint } =
      state;
    expect(unwrap(restoreState(checkpoint, legacy))).toEqual(state);
    expect(openedConversationIds).toEqual([]);
    expect(activeConversationId).toBeNull();
    for (const invalid of [
      { openedConversationIds: ["unknown"], activeConversationId: "unknown" },
      { openedConversationIds: [], activeConversationId: "lea-chat" },
      {
        openedConversationIds: ["lea-chat", "lea-chat"],
        activeConversationId: "lea-chat",
      },
    ])
      expect(restoreState({ ...state, ...invalid }, legacy).ok).toBe(false);
  });
  it("starts a block simulation with its inherited conversation and an empty history", () => {
    const content = testContent(conversationStory());
    const simulation = start(content, {
      mode: "simulation",
      startAt: { ...content.story.entryPoint, blockId: "ana-news" },
    });
    expect(simulation.activeConversationId).toBe("ana-chat");
    expect(simulation.openedConversationIds).toEqual(["ana-chat"]);
    expect(simulation.conversations["lea-chat"]).toEqual([]);
    expect(
      step(content, simulation).state.conversations["ana-chat"]?.[0]?.senderId,
    ).toBe("ana");
  });
});
