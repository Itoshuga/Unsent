import { expect, it } from "vitest";
import { linearStory } from "../testing/story";
import { command, start, step, testContent, unwrap } from "../testing/runtime";
import { decide } from "./runtime";
import { restoreState } from "./restore";
import { validateStory } from "../story/validation";
import { builtinRegistry } from "../blocks/builtins";
it("executes and restores an image attachment, refusing missing assets", () => {
  const story = linearStory();
  story.assets = [{ id: "photo", mimeType: "image/webp" }];
  const graph = story.chapters[0]!.scenes[0]!.graph;
  graph.blocks[0] = {
    id: "arrival",
    type: "message.image",
    version: 1,
    config: {
      conversationId: "lea-chat",
      senderId: "lea",
      text: "La photo",
      assetId: "photo",
      altText: "Le quai vide",
    },
  };
  const content = testContent(story),
    event = step(content, start(content));
  expect(event.state.conversations["lea-chat"]![0]?.attachment).toEqual({
    kind: "image",
    assetId: "photo",
    altText: "Le quai vide",
  });
  expect(
    unwrap(restoreState(JSON.parse(JSON.stringify(event.state)), content)),
  ).toEqual(event.state);
  story.assets = [];
  expect(validateStory(story, builtinRegistry).ok).toBe(false);
});
it("permits typed test variable edits only in a paused simulation, with replay protection", () => {
  const story = linearStory();
  story.variables = [
    {
      id: "trust",
      name: "Trust",
      scope: "global",
      type: "integer",
      initialValue: 0,
    },
  ];
  story.variables.push({
    id: "long",
    name: "Long",
    scope: "global",
    type: "string",
    initialValue: "",
  });
  const content = testContent(story),
    action = {
      type: "simulation.variable",
      reference: { scope: "global", variableId: "trust" },
      value: 5,
    };
  const playing = step(content, start(content), { type: "pause" }).state;
  expect(decide(playing, command(playing, action), content).kind).toBe(
    "rejected",
  );
  let simulation = start(content, { mode: "simulation" });
  expect(decide(simulation, command(simulation, action), content).kind).toBe(
    "rejected",
  );
  simulation = step(content, simulation, { type: "pause" }).state;
  expect(
    decide(
      simulation,
      command(simulation, {
        ...action,
        reference: { scope: "global", variableId: "long" },
        value: "\n".repeat(8000),
      }),
      content,
    ).kind,
  ).toBe("rejected");
  const c = command(simulation, action),
    result = decide(simulation, c, content);
  expect(result.kind).toBe("accepted");
  if (result.kind !== "accepted") throw Error();
  expect(result.state.variables["global:trust"]?.value).toBe(5);
  expect(decide(result.state, c, content).kind).toBe("duplicate");
  expect(unwrap(restoreState(result.state, content))).toEqual(result.state);
  expect(
    decide(
      simulation,
      command(simulation, { ...action, value: "five" }),
      content,
    ).kind,
  ).toBe("rejected");
});
