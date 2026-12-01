import { describe, expect, it, vi } from "vitest";
import { createDraft } from "../model/create";
import { StoryFault } from "../model/faults";
import type { StoryRepository, WriteReceipt } from "../ports/story-repository";
import { editDraft } from "./edit-draft";

const storyId = "00000000-0000-4000-8000-000000000001";
const commandId = "00000000-0000-4000-8000-000000000002";
function fixture() {
  let next = 0;
  const created = createDraft(
    {
      storyId,
      title: "Initial",
      language: "fr",
      playerName: "Vous",
      chapterTitle: "Un",
      sceneTitle: "Une",
    },
    () => `id-${++next}`,
  );
  if (!created.ok) throw new Error("Invalid fixture");
  const draft = created.value;
  const request = {
    storyId,
    commandId,
    expectedRevision: 0,
    intentHash: "a".repeat(64),
    command: {
      type: "chapter.rename" as const,
      id: draft.chapters[0]!.id,
      title: "Renommé",
    },
  };
  const repository: StoryRepository = {
    list: vi.fn(),
    load: vi.fn().mockResolvedValue(draft),
    receipt: vi.fn().mockResolvedValue(null),
    save: vi.fn(),
    duplicate: vi.fn(),
  };
  return { draft, request, repository };
}
describe("draft write coordination", () => {
  it("returns a committed receipt after a lost response without reapplying a command", async () => {
    const { request, repository } = fixture();
    let committed: WriteReceipt | null = null;
    vi.mocked(repository.receipt).mockImplementation(async () => committed);
    vi.mocked(repository.save).mockImplementation(async (input) => {
      expect(input.patch.chapters.upsert[0]?.title).toBe("Renommé");
      committed = { storyId, revision: 1, intentHash: request.intentHash };
      throw new StoryFault("unavailable");
    });
    await expect(
      editDraft(repository, request, () => "new-id"),
    ).rejects.toMatchObject({ code: "unavailable" });
    await expect(
      editDraft(repository, request, () => "new-id"),
    ).resolves.toEqual(committed);
    expect(repository.load).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledTimes(1);
  });
  it("refuses stale form revisions before proposing any write", async () => {
    const { request, repository } = fixture();
    await expect(
      editDraft(
        repository,
        { ...request, expectedRevision: 1 },
        () => "new-id",
      ),
    ).rejects.toMatchObject({ code: "conflict" });
    expect(repository.save).not.toHaveBeenCalled();
  });
});
