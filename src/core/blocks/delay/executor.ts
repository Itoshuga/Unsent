import { NarrativeFault } from "../../shared/diagnostics";
import type { BlockOutcome, ResumeInput } from "../contracts";
import type { DelayConfig } from "./schema";
export function executeDelay(config: DelayConfig): BlockOutcome {
  return {
    effects: [],
    control: { kind: "wait", instruction: { kind: "delay", ...config } },
  };
}
export function resumeDelay(
  _config: DelayConfig,
  _context: unknown,
  input: ResumeInput,
): BlockOutcome {
  if (input.kind !== "delay") throw new NarrativeFault("delay.invalid_resume");
  return { effects: [], control: { kind: "continue", portId: "next" } };
}
