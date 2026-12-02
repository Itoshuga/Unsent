import { expect, it } from "vitest";
import { createDraft } from "@/domains/stories/model/create";
import { studioSceneFromDraft } from "./from-draft";
import { studioMediaSnapshot } from "./media-snapshot";
it("matches the acknowledged graph after a save but detects concurrent scene and shared context edits", () => {
  let ordinal = 0;
  const draft = createDraft(
    {
      storyId: "f856eff0-81d4-47b6-883e-29b49e847102",
      title: "World",
      language: "fr",
      playerName: "Player",
      chapterTitle: "Chapter",
      sceneTitle: "Scene",
    },
    () => `id-${++ordinal}`,
  );
  if (!draft.ok) throw Error("fixture");
  const source = studioSceneFromDraft(
    draft.value,
    draft.value.chapters[0]!.scenes[0]!.id,
  );
  const document = {
    graph: {
      ...source.scene.graph,
      blocks: [
        {
          id: "delay",
          type: "delay",
          version: 1,
          config: { durationMs: 1, mode: "active" },
        },
      ],
    },
    layout: source.layout,
  };
  const saved = {
    ...source,
    scene: { ...source.scene, graph: document.graph },
    context: { ...source.context, revision: 3 },
  };
  expect(studioMediaSnapshot(source, document)).toBe(
    studioMediaSnapshot(saved),
  );
  expect(studioMediaSnapshot(source)).not.toBe(studioMediaSnapshot(saved));
  expect(
    studioMediaSnapshot({
      ...saved,
      context: {
        ...saved.context,
        metadata: { ...saved.context.metadata, synopsis: "Edited elsewhere" },
      },
    }),
  ).not.toBe(studioMediaSnapshot(saved));
  expect(
    studioMediaSnapshot({
      ...saved,
      layout: { ...saved.layout, viewport: { x: 2, y: 1, zoom: 1 } },
    }),
  ).not.toBe(studioMediaSnapshot(saved));
});
