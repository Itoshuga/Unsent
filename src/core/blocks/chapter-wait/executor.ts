import type { BlockOutcome } from "../contracts";
export function executeChapterWait(config: {
  readonly continuationId: string;
}): BlockOutcome {
  return {
    effects: [],
    control: { kind: "await-content", continuationId: config.continuationId },
  };
}
