import { describe, expect, it } from "vitest";
import { linearStory } from "../testing/story";
import { command, start, step, testContent, unwrap } from "../testing/runtime";
import { decide } from "./runtime";
import { restoreState } from "./restore";

const trust = { scope: "global", variableId: "trust" } as const;
const atLeast60 = {
  op: "gte",
  left: { kind: "variable", ...trust },
  right: { kind: "literal", valueType: "integer", value: 60 },
};

function branchingStory() {
  const story = linearStory();
  story.variables.push({
    id: "trust",
    name: "Confiance",
    scope: "global",
    type: "integer",
    initialValue: 20,
  });
  const graph = story.chapters[0]!.scenes[0]!.graph;
  graph.blocks = [
    {
      id: "arrival",
      type: "choice",
      version: 1,
      config: {
        conversationId: "lea-chat",
        options: [
          { id: "yes", text: "Je t’aide." },
          { id: "no", text: "Je reste ici." },
          { id: "secret", text: "Le code ?", condition: atLeast60 },
        ],
      },
    },
    {
      id: "raise",
      type: "variable.set",
      version: 1,
      config: {
        reference: trust,
        value: { kind: "literal", valueType: "integer", value: 80 },
      },
    },
    {
      id: "gate",
      type: "condition",
      version: 1,
      config: { expression: atLeast60 },
    },
    {
      id: "trusted",
      type: "message.text",
      version: 1,
      config: {
        conversationId: "lea-chat",
        senderId: "lea",
        text: "Voici le code.",
      },
    },
    {
      id: "normal",
      type: "message.text",
      version: 1,
      config: {
        conversationId: "lea-chat",
        senderId: "lea",
        text: "À plus tard.",
      },
    },
    {
      id: "ending",
      type: "story.end",
      version: 1,
      config: { endingId: "shared-ending" },
    },
  ];
  graph.edges = [
    ["arrival", "yes", "raise"],
    ["arrival", "no", "gate"],
    ["arrival", "secret", "gate"],
    ["raise", "next", "gate"],
    ["gate", "true", "trusted"],
    ["gate", "false", "normal"],
    ["trusted", "next", "ending"],
    ["normal", "next", "ending"],
  ].map(([fromBlockId, fromPortId, toBlockId], index) => ({
    id: `e${index}`,
    fromBlockId: fromBlockId!,
    fromPortId: fromPortId!,
    toBlockId: toBlockId!,
  }));
  return story;
}

describe("choices and branches", () => {
  it.each([
    ["yes", "Voici le code.", 80],
    ["no", "À plus tard.", 20],
  ] as const)(
    "executes %s and converges without duplicate answers",
    (optionId, text, value) => {
      const content = testContent(branchingStory());
      const waiting = step(content, start(content)).state;
      expect(
        waiting.wait?.instruction.kind === "choice" &&
          waiting.wait.instruction.options.map(({ id }) => id),
      ).toEqual(["yes", "no"]);
      const restored = unwrap(
        restoreState(JSON.parse(JSON.stringify(waiting)), content),
      );
      expect(
        decide(
          restored,
          command(restored, {
            type: "choose",
            waitId: restored.wait!.id,
            optionId: "secret",
          }),
          content,
        ).kind,
      ).toBe("rejected");
      const input = command(restored, {
        type: "choose",
        waitId: restored.wait!.id,
        optionId,
      });
      const chosen = decide(restored, input, content);
      if (chosen.kind !== "accepted") throw new Error("Choice rejected");
      expect(decide(chosen.state, input, content).kind).toBe("duplicate");
      expect(
        decide(
          chosen.state,
          command(chosen.state, {
            type: "choose",
            waitId: restored.wait!.id,
            optionId,
          }),
          content,
        ).kind,
      ).toBe("rejected");
      let current = chosen.state;
      while (current.status !== "completed")
        current = step(content, current).state;
      expect(current.variables["global:trust"]?.value).toBe(value);
      expect(current.choices[restored.wait!.id]).toBe(optionId);
      expect(
        current.conversations["lea-chat"]!.map((message) => message.senderId),
      ).toEqual(["player", "lea"]);
      expect(current.conversations["lea-chat"]![1]!.text).toBe(text);
      expect(current.endings).toEqual(["shared-ending"]);
    },
  );
  it("reports a choice with no available option as an execution error", () => {
    const story = branchingStory();
    story.chapters[0]!.scenes[0]!.graph.blocks[0]!.config = {
      conversationId: "lea-chat",
      options: [
        { id: "yes", text: "Secret", condition: atLeast60 },
        { id: "no", text: "Autre", condition: atLeast60 },
        { id: "secret", text: "Code", condition: atLeast60 },
      ],
    };
    const content = testContent(story);
    const next = step(content, start(content));
    expect(next.state.status).toBe("error");
    expect(next.state.error?.code).toBe("choice.no_available_option");
    expect(next.state.conversations["lea-chat"]).toHaveLength(0);
  });
});

describe("scene and chapter boundaries", () => {
  it("retains global/character values, resets scene values on reentry, and emits into different conversations", () => {
    const story = linearStory();
    story.characters.push({ id: "ana", displayName: "Ana" });
    story.conversations.push({
      id: "ana-chat",
      title: "Ana",
      kind: "private",
      participantIds: ["ana", "player"],
    });
    story.variables = [
      {
        id: "trust",
        name: "Confiance",
        scope: "global",
        type: "integer",
        initialValue: 0,
      },
      {
        id: "bond",
        name: "Lien",
        scope: "character",
        ownerId: "lea",
        type: "integer",
        initialValue: 1,
      },
      {
        id: "clue",
        name: "Indice",
        scope: "scene",
        ownerId: "station",
        type: "integer",
        initialValue: 10,
      },
      {
        id: "clue",
        name: "Indice",
        scope: "scene",
        ownerId: "roof",
        type: "integer",
        initialValue: 9,
      },
    ];
    const graph = story.chapters[0]!.scenes[0]!.graph;
    const references = [
      trust,
      { scope: "character", ownerId: "lea", variableId: "bond" },
      { scope: "scene", ownerId: "station", variableId: "clue" },
    ];
    graph.blocks = references.map((reference, index) => ({
      id: index === 0 ? "arrival" : `set${index}`,
      type: "variable.set",
      version: 1,
      config: {
        reference,
        value: { kind: "literal", valueType: "integer", value: 70 + index },
      },
    }));
    graph.blocks.push(
      {
        id: "out",
        type: "scene.transition",
        version: 1,
        config: {
          target: { chapterId: "chapter-2", sceneId: "roof", blockId: "phone" },
        },
      },
      {
        id: "ending",
        type: "story.end",
        version: 1,
        config: { endingId: "returned" },
      },
    );
    graph.edges = [
      ["arrival", "set1"],
      ["set1", "set2"],
      ["set2", "out"],
    ].map(([fromBlockId, toBlockId], index) => ({
      id: `e${index}`,
      fromBlockId: fromBlockId!,
      fromPortId: "next",
      toBlockId: toBlockId!,
    }));
    story.chapters.push({
      id: "chapter-2",
      title: "Le toit",
      order: 1,
      scenes: [
        {
          id: "roof",
          title: "Une autre voix",
          graph: {
            sceneId: "roof",
            entryBlockId: "phone",
            blocks: [
              {
                id: "phone",
                type: "message.text",
                version: 1,
                config: {
                  conversationId: "ana-chat",
                  senderId: "ana",
                  text: "Je suis là-haut.",
                },
              },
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
            edges: [
              {
                id: "roof-edge",
                fromBlockId: "phone",
                fromPortId: "next",
                toBlockId: "back",
              },
            ],
          },
        },
      ],
    });
    const content = testContent(story);
    let current = start(content);
    for (let index = 0; index < 4; index++)
      current = step(content, current).state;
    expect(current.cursor.chapterId).toBe("chapter-2");
    expect(current.variables["global:trust"]?.value).toBe(70);
    expect(current.variables["character:lea:bond"]?.value).toBe(71);
    expect(current.variables["scene:station:clue"]).toBeUndefined();
    expect(current.variables["scene:roof:clue"]?.value).toBe(9);
    current = step(content, current).state;
    expect(current.conversations["ana-chat"]).toHaveLength(1);
    expect(current.conversations["lea-chat"]).toHaveLength(0);
    current = step(content, current).state;
    expect(current.variables["scene:station:clue"]?.value).toBe(10);
    expect(current.variables["scene:roof:clue"]).toBeUndefined();
    expect(step(content, current).state.endings).toEqual(["returned"]);
  });
  it("distinguishes an unfinished chapter continuation from a story ending", () => {
    const story = linearStory();
    story.conversations = [];
    const graph = story.chapters[0]!.scenes[0]!.graph;
    graph.blocks = [
      {
        id: "arrival",
        type: "chapter.wait",
        version: 1,
        config: { continuationId: "next-episode" },
      },
    ];
    graph.edges = [];
    const content = testContent(story);
    const state = step(content, start(content)).state;
    expect(state.status).toBe("awaiting-content");
    expect(state.continuationId).toBe("next-episode");
    expect(state.endings).toEqual([]);
    expect(restoreState(JSON.parse(JSON.stringify(state)), content).ok).toBe(
      true,
    );
  });
});
