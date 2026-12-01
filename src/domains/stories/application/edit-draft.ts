import { applyDraftCommand } from "../model/commands";
import { diffDraft } from "../model/patch";
import { StoryFault } from "../model/faults";
import type { DraftCommand, IdFactory } from "../model/schema";
import type { StoryRepository, WriteReceipt } from "../ports/story-repository";

export async function editDraft(
  repository: StoryRepository,
  request: {
    storyId: string;
    commandId: string;
    expectedRevision: number;
    command: DraftCommand;
    intentHash: string;
  },
  id: IdFactory,
): Promise<WriteReceipt> {
  const committed = await repository.receipt(
    request.commandId,
    request.storyId,
    request.intentHash,
  );
  if (committed) return committed;
  const before = await repository.load(request.storyId);
  if (!before) throw new StoryFault("not_found");
  if (before.revision !== request.expectedRevision)
    throw new StoryFault("conflict");
  const next = applyDraftCommand(before, request.command, id);
  if (!next.ok) {
    const code = next.diagnostics[0]?.code;
    throw new StoryFault(
      code === "draft.player_protected"
        ? "player_protected"
        : code === "draft.references_invalid"
          ? "referenced"
          : "invalid",
    );
  }
  return repository.save({
    storyId: request.storyId,
    commandId: request.commandId,
    expectedRevision: request.expectedRevision,
    patch: diffDraft(before, next.value),
    intentHash: request.intentHash,
  });
}
