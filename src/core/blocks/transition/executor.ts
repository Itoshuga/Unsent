import type { BlockOutcome } from "../contracts";
import type { TransitionConfig } from "./schema";
export function executeTransition(config: TransitionConfig): BlockOutcome {
  return { effects: [], control: { kind: "jump", target: config.target } };
}
