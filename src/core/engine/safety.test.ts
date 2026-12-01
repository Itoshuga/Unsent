import { describe, expect, it } from "vitest";
import { z } from "zod";
import { builtinModules } from "../blocks/builtins";
import type { BlockContext, BlockOutcome } from "../blocks/contracts";
import { defineBlock } from "../blocks/definition";
import { createBlockRegistry } from "../blocks/registry";
import { linearStory } from "../testing/story";
import { start, step, testContent, unwrap } from "../testing/runtime";
import { drawRandom } from "./random";
import { restoreState } from "./restore";

function extension(execute: (context: BlockContext) => BlockOutcome) {
  const extra = defineBlock({
    type: "test.extension",
    version: 1,
    category: "logic",
    schema: z.strictObject({}),
    ports: () => [{ id: "next", required: true }],
    validate: () => [],
    execute: (_, context) => execute(context),
  });
  const story = linearStory();
  story.chapters[0]!.scenes[0]!.graph.blocks[0] = {
    id: "arrival",
    type: "test.extension",
    version: 1,
    config: {},
  };
  return testContent(story, createBlockRegistry([...builtinModules, extra]));
}

describe("maintainer extension boundary", () => {
  it.each([
    {
      label: "throw",
      execute: () => {
        throw new Error("Private internal failure");
      },
      code: "block.exception",
    },
    {
      label: "invalid port",
      execute: () =>
        ({
          effects: [
            {
              type: "message.added",
              conversationId: "lea-chat",
              senderId: "lea",
              text: "Must not survive",
            },
          ],
          control: { kind: "continue", portId: "missing" },
        }) as BlockOutcome,
      code: "block.invalid_output",
    },
    {
      label: "invalid effect",
      execute: () =>
        ({
          effects: [
            {
              type: "message.added",
              conversationId: "lea-chat",
              senderId: "missing",
              text: "Must not survive",
            },
          ],
          control: { kind: "continue", portId: "next" },
        }) as BlockOutcome,
      code: "message.invalid_participant",
    },
    {
      label: "malformed data",
      execute: () =>
        ({
          effects: [],
          control: { kind: "finish", endingId: "end" },
          surprise: true,
        }) as BlockOutcome,
      code: "block.invalid_outcome",
    },
    {
      label: "mutation of read-only context",
      execute: (context: BlockContext) => {
        Object.assign(context, { randomState: 1 });
        return {
          effects: [],
          control: { kind: "continue", portId: "next" },
        } as BlockOutcome;
      },
      code: "block.exception",
    },
    {
      label: "invalid effect after a valid message",
      execute: () =>
        ({
          effects: [
            {
              type: "message.added",
              conversationId: "lea-chat",
              senderId: "lea",
              text: "Must not survive",
            },
            {
              type: "variable.changed",
              reference: { scope: "global", variableId: "missing" },
              value: true,
            },
          ],
          control: { kind: "continue", portId: "next" },
        }) as BlockOutcome,
      code: "variable.missing",
    },
  ])("fails atomically on $label", ({ execute, code }) => {
    const content = extension(execute);
    const initial = start(content);
    const next = step(content, initial);
    expect(next.state.status).toBe("error");
    expect(next.state.error?.code).toBe(code);
    expect(next.state.visits).toEqual({});
    expect(next.state.conversations["lea-chat"]).toEqual([]);
    expect(next.events.map(({ payload }) => payload.type)).toEqual([
      "clock.updated",
      "execution.failed",
      "command.completed",
    ]);
    expect(initial.status).toBe("running");
    expect(
      restoreState(JSON.parse(JSON.stringify(next.state)), content).ok,
    ).toBe(true);
  });
  it("restores a seeded random extension with identical draws without modifying the engine", () => {
    const content = extension((context) => ({
      effects: [{ type: "random.drawn", ...drawRandom(context.randomState) }],
      control: { kind: "continue", portId: "next" },
    }));
    const initial = start(content);
    const restored = unwrap(
      restoreState(JSON.parse(JSON.stringify(initial)), content),
    );
    expect(step(content, restored)).toEqual(step(content, initial));
    expect(step(content, initial).state.randomState).toBe(11_355_432);
    expect(() => drawRandom(0)).toThrow();
  });
});

describe("bounded execution", () => {
  it("yields between batches and stops an automatic cycle across commands", () => {
    const content = extension(() => ({
      effects: [],
      control: { kind: "continue", portId: "next" },
    }));
    // Redirect the original first output to itself in a separate validated fixture.
    const story = linearStory();
    const graph = story.chapters[0]!.scenes[0]!.graph;
    graph.blocks = [
      {
        id: "arrival",
        type: "condition",
        version: 1,
        config: {
          expression: {
            op: "eq",
            left: { kind: "literal", valueType: "integer", value: 1 },
            right: { kind: "literal", valueType: "integer", value: 1 },
          },
        },
      },
      {
        id: "ending",
        type: "story.end",
        version: 1,
        config: { endingId: "end" },
      },
    ];
    graph.edges = [
      {
        id: "true-edge",
        fromBlockId: "arrival",
        fromPortId: "true",
        toBlockId: "arrival",
      },
      {
        id: "false-edge",
        fromBlockId: "arrival",
        fromPortId: "false",
        toBlockId: "ending",
      },
    ];
    const looping = testContent(story);
    const first = step(looping, start(looping, { automaticStepLimit: 5 }), {
      maxSteps: 3,
    });
    expect(first.state.automaticSteps).toBe(3);
    expect(first.state.status).toBe("running");
    const second = step(looping, first.state);
    expect(second.state.error?.code).toBe("execution.loop_budget_exceeded");
    expect(second.state.automaticSteps).toBe(3);
    expect(step(content, start(content)).state.status).toBe("waiting");
  });
  it("does not reset the safety budget at a scene or chapter transition", () => {
    const story = linearStory();
    const graph = story.chapters[0]!.scenes[0]!.graph;
    graph.blocks = [
      {
        id: "arrival",
        type: "scene.transition",
        version: 1,
        config: {
          target: { chapterId: "chapter-2", sceneId: "roof", blockId: "back" },
        },
      },
    ];
    graph.edges = [];
    story.chapters.push({
      id: "chapter-2",
      title: "Toit",
      order: 1,
      scenes: [
        {
          id: "roof",
          title: "Retour",
          graph: {
            sceneId: "roof",
            entryBlockId: "back",
            blocks: [
              {
                id: "back",
                type: "scene.transition",
                version: 1,
                config: { target: story.entryPoint },
              },
            ],
            edges: [],
          },
        },
      ],
    });
    const content = testContent(story);
    let state = start(content, { automaticStepLimit: 3 });
    for (let index = 0; index < 4; index++) state = step(content, state).state;
    expect(state.error?.code).toBe("execution.loop_budget_exceeded");
    expect(state.automaticSteps).toBe(3);
  });
  it.each([0, 1])(
    "only a positive consumed delay resets the budget (duration %i)",
    (durationMs) => {
      const story = linearStory();
      const graph = story.chapters[0]!.scenes[0]!.graph;
      graph.blocks = [
        {
          id: "arrival",
          type: "delay",
          version: 1,
          config: { durationMs, mode: "elapsed" },
        },
      ];
      graph.edges = [
        {
          id: "loop",
          fromBlockId: "arrival",
          fromPortId: "next",
          toBlockId: "arrival",
        },
      ];
      const content = testContent(story);
      let state = start(content, { automaticStepLimit: 3 });
      for (let index = 0; index < 4; index++) {
        state = step(content, state).state;
        if (state.status === "error") break;
        state = step(content, state, {
          type: "wake",
          waitId: state.wait!.id,
          clock: {
            wallTimeMs: state.clock.wallTimeMs + durationMs,
            activeTimeMs: state.clock.activeTimeMs,
          },
        }).state;
      }
      expect(state.status).toBe(durationMs === 0 ? "error" : "running");
      if (durationMs === 0)
        expect(state.error?.code).toBe("execution.loop_budget_exceeded");
    },
  );
});
