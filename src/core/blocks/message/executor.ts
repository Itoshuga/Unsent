import type { BlockOutcome } from "../contracts";
import type { MessageConfig } from "./schema";

export function executeMessage(config: MessageConfig): BlockOutcome {
  return {
    effects: [{ type: "message.added", ...config }],
    control: { kind: "continue", portId: "next" },
  };
}
