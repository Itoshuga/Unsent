import type { BlockContext, BlockOutcome } from "../contracts";
import { resolveConversation } from "../conversation-start/context";
import type { MessageConfig } from "./schema";

export function executeMessage(
  config: MessageConfig,
  context: BlockContext,
): BlockOutcome {
  return {
    effects: [
      {
        type: "message.added",
        conversationId: resolveConversation(config.conversationId, context),
        senderId: config.senderId,
        text: config.text,
      },
    ],
    control: { kind: "continue", portId: "next" },
  };
}
