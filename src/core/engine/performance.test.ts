import { expect, it } from "vitest";
import { linearStory } from "../testing/story";
import { start, step, testContent } from "../testing/runtime";

it("keeps execution batches bounded on a 1000-block scene", () => {
  const story = linearStory();
  const graph = story.chapters[0]!.scenes[0]!.graph;
  graph.blocks = Array.from({ length: 1000 }, (_, index) => ({
    id: index === 0 ? "arrival" : `block-${index}`,
    version: 1,
    type: index === 999 ? "story.end" : "condition",
    config:
      index === 999
        ? { endingId: "end" }
        : {
            expression: {
              op: "eq",
              left: { kind: "literal", valueType: "integer", value: 1 },
              right: { kind: "literal", valueType: "integer", value: 1 },
            },
          },
  }));
  graph.edges = graph.blocks.slice(0, -1).flatMap((block, index) =>
    ["true", "false"].map((port) => ({
      id: `e-${index}-${port}`,
      fromBlockId: block.id,
      fromPortId: port,
      toBlockId: `block-${index + 1}`,
    })),
  );
  const content = testContent(story);
  content.scene("station"); // Scene preparation is measured separately from the warm batch.
  let state = start(content);
  for (let index = 0; index < 8; index++) state = step(content, state).state;
  const durations: number[] = [];
  for (let index = 0; index < 30; index++) {
    const before = performance.now();
    const transition = step(content, state);
    durations.push(performance.now() - before);
    expect(transition.state.automaticSteps - state.automaticSteps).toBe(100);
    expect(
      transition.events.filter(
        ({ payload }) => payload.type === "block.visited",
      ),
    ).toHaveLength(100);
    expect(transition.state.status).toBe("running");
  }
  durations.sort((a, b) => a - b);
  console.info(
    `engine benchmark: Node ${process.versions.node}, 1000 blocks, warm batch of 100 at visit 800, 30 samples, median=${durations[15]!.toFixed(2)}ms p95=${durations[28]!.toFixed(2)}ms`,
  );
});
