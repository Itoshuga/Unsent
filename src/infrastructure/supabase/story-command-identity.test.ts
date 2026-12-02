import { expect, it, vi } from "vitest";
import { createDraft } from "@/domains/stories/model/create";
import { draftContentHash } from "./story-command-identity";
vi.mock("server-only", () => ({}));
it("allows resource revisions to advance while detecting concurrent edits to the project", () => {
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
  const baseline = draftContentHash(draft.value);
  expect(
    draftContentHash({
      ...draft.value,
      revision: 3,
      assets: [
        {
          id: "2acbe782-f917-41fb-b55a-7431ac21da5a",
          label: "Image",
          altText: "Paysage",
          rightsBasis: "original",
          source: "",
          mimeType: "image/webp",
          state: "ready",
          width: 1200,
          height: 800,
          bytes: 4200,
        },
      ],
    }),
  ).toBe(baseline);
  expect(
    draftContentHash({
      ...draft.value,
      metadata: { ...draft.value.metadata, synopsis: "Concurrent edit" },
    }),
  ).not.toBe(baseline);
  expect(
    draftContentHash({
      ...draft.value,
      characters: draft.value.characters.map((c) => ({
        ...c,
        displayName: "Other name",
      })),
    }),
  ).not.toBe(baseline);
});
