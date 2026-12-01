import { describe, expect, it } from "vitest";
import { z } from "zod";
import { builtinModules, builtinRegistry } from "../blocks/builtins";
import { createBlockRegistry } from "../blocks/registry";
import { defineBlock } from "../blocks/definition";
import { linearStory } from "../testing/story";
import { validateStory } from "./validation";
import {
  evaluateExpression,
  expressionSchema,
  validateExpression,
  type Expression,
} from "./conditions";
import { initialVariables, variableSchema } from "./variables";
import { parseData } from "../shared/json";

describe("versioned narrative validation", () => {
  it("accepts and freezes a complete linear story without requiring a choice", () => {
    const source = linearStory();
    const result = validateStory(source, builtinRegistry);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(Object.isFrozen(result.value.story.chapters[0]?.scenes)).toBe(
        true,
      );
      source.metadata.title = "Changed";
      expect(result.value.story.metadata.title).toBe("Signal de nuit");
    }
  });
  it("rejects missing references, unsupported blocks and invalid output connections", () => {
    for (const mutate of [
      (story: ReturnType<typeof linearStory>) => {
        story.entryPoint.blockId = "missing";
      },
      (story: ReturnType<typeof linearStory>) => {
        story.chapters[0]!.scenes[0]!.graph.blocks[0]!.version = 2;
      },
      (story: ReturnType<typeof linearStory>) => {
        story.chapters[0]!.scenes[0]!.graph.edges[0]!.fromPortId = "unknown";
      },
      (story: ReturnType<typeof linearStory>) => {
        story.chapters[0]!.scenes[0]!.graph.edges.pop();
      },
      (story: ReturnType<typeof linearStory>) => {
        story.conversations[0]!.participantIds[1] = "missing";
      },
    ]) {
      const story = linearStory();
      mutate(story);
      expect(validateStory(story, builtinRegistry).ok).toBe(false);
    }
    expect(
      validateStory(
        { ...linearStory(), formatVersion: "2.0.0" },
        builtinRegistry,
      ).ok,
    ).toBe(false);
  });
  it("registers a maintainer block without changing the engine or built-in catalogue", () => {
    const blockModule = defineBlock({
      type: "test.pass",
      version: 1,
      category: "logic",
      schema: z.strictObject({}),
      ports: () => [{ id: "next", required: true }],
      validate: () => [],
      execute: () => ({
        effects: [],
        control: { kind: "continue", portId: "next" },
      }),
    });
    const registry = createBlockRegistry([...builtinModules, blockModule]);
    const story = linearStory();
    story.chapters[0]!.scenes[0]!.graph.blocks[0] = {
      id: "arrival",
      type: "test.pass",
      version: 1,
      config: {},
    };
    expect(validateStory(story, registry).ok).toBe(true);
    expect(validateStory(story, builtinRegistry).ok).toBe(false);
    expect(() => createBlockRegistry([blockModule, blockModule])).toThrow(
      "Duplicate",
    );
  });
});

describe("typed variables and conditions", () => {
  const definition = variableSchema.parse({
    id: "trust",
    name: "Confiance",
    scope: "global",
    type: "integer",
    initialValue: 60,
  });
  const expression: Expression = {
    op: "all",
    terms: [
      {
        op: "gte",
        left: { kind: "variable", scope: "global", variableId: "trust" },
        right: { kind: "literal", valueType: "integer", value: 60 },
      },
    ],
  };
  it("evaluates structured expressions and refuses implicit type conversion", () => {
    expect(parseData(expressionSchema, expression).ok).toBe(true);
    expect(validateExpression(expression, [definition], "station")).toEqual([]);
    expect(
      evaluateExpression(
        expression,
        initialVariables([definition], "station"),
        "station",
      ),
    ).toBe(true);
    const invalid: Expression = {
      op: "eq",
      left: { kind: "variable", scope: "global", variableId: "trust" },
      right: { kind: "literal", valueType: "string", value: "60" },
    };
    expect(validateExpression(invalid, [definition], "station")[0]?.code).toBe(
      "condition.incompatible_types",
    );
    expect(() =>
      evaluateExpression(
        invalid,
        initialVariables([definition], "station"),
        "station",
      ),
    ).toThrow("condition.incompatible_types");
  });
  it("rejects expressions beyond the depth budget and invalid variable defaults", () => {
    let nested: Expression = expression;
    for (let i = 0; i < 17; i++) nested = { op: "not", term: nested };
    expect(parseData(expressionSchema, nested).ok).toBe(false);
    expect(
      variableSchema.safeParse({ ...definition, initialValue: 1.5 }).success,
    ).toBe(false);
    expect(
      variableSchema.safeParse({ ...definition, scope: "character" }).success,
    ).toBe(false);
  });
});
