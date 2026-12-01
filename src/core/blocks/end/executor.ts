import type { BlockOutcome } from "../contracts";
export function executeEnding(config: {
  readonly endingId: string;
}): BlockOutcome {
  return {
    effects: [],
    control: { kind: "finish", endingId: config.endingId },
  };
}
