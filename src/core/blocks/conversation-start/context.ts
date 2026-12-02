import type { BlockContext } from "../contracts";
import { NarrativeFault } from "../../shared/diagnostics";

export function resolveConversation(
  explicitId: string | undefined,
  context: BlockContext,
): string {
  const id = explicitId ?? context.activeConversationId;
  if (!id) throw new NarrativeFault("conversation.start_required");
  return id;
}
