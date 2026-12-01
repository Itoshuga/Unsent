import { expect, it } from "vitest";
import { saveScene } from "./save-scene";
import type { SceneRepository } from "../ports/scene-repository";
const storyId = "f856eff0-81d4-47b6-883e-29b49e847102",
  sceneId = "scene";
it("returns a committed receipt before reading a newer draft or applying again", async () => {
  const receipt = { storyId, sceneId, revision: 2, intentHash: "a".repeat(64) };
  const repository: SceneRepository = {
    receipt: async () => receipt,
    load: async () => {
      throw Error("must not reload");
    },
    save: async () => {
      throw Error("must not write");
    },
  };
  expect(
    await saveScene(
      repository,
      storyId,
      sceneId,
      {
        commandId: "36abfede-7e39-480a-ab41-601859ff5711",
        expectedRevision: 1,
        graph: null,
        layout: { version: 1, nodes: [], viewport: null },
      },
      () => receipt.intentHash,
    ),
  ).toBe(receipt);
});
