import type { BlockEffect, PendingWait } from "../blocks/contracts";
import type { BlockAddress } from "../shared/diagnostics";
import type { Clock, NarrativeState } from "./schema";

export type EventPayload =
  | BlockEffect
  | { readonly type: "clock.updated"; readonly clock: Clock }
  | {
      readonly type: "block.visited";
      readonly address: BlockAddress;
      readonly visit: number;
    }
  | {
      readonly type: "position.changed";
      readonly target: BlockAddress;
      readonly jump?: true;
    }
  | { readonly type: "wait.opened"; readonly wait: PendingWait }
  | { readonly type: "wait.closed"; readonly meaningful: boolean }
  | { readonly type: "run.paused" }
  | { readonly type: "run.resumed" }
  | { readonly type: "story.ended"; readonly endingId: string }
  | { readonly type: "chapter.awaiting"; readonly continuationId: string }
  | {
      readonly type: "execution.failed";
      readonly code: string;
      readonly address: BlockAddress;
    }
  | { readonly type: "command.completed"; readonly fingerprint: string };
export interface NarrativeEvent {
  readonly eventVersion: 1;
  readonly id: string;
  readonly runId: string;
  readonly releaseId: string;
  readonly sequence: number;
  readonly commandId: string;
  readonly executionId: string | null;
  readonly payload: EventPayload;
}
export interface Transition {
  readonly kind: "accepted";
  readonly state: NarrativeState;
  readonly events: readonly NarrativeEvent[];
}
