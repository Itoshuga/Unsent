import type { NarrativeState, NarrativeEvent } from "@/core";
import type { PlayerSource } from "../model/source";
import type { PhoneState } from "../model/phone";
export interface LocalRun {
  published?: boolean;
  parentRunId?: string;
  key: string;
  ownerId: string;
  version: number;
  releaseId: string;
  source: PlayerSource;
  state: NarrativeState;
  observedClock: NarrativeState["clock"];
  phone: PhoneState;
  updatedAt: number;
}
export interface RunRepository {
  load(key: string): Promise<LocalRun | null>;
  commit(
    expectedVersion: number | null,
    next: LocalRun,
    events?: readonly NarrativeEvent[],
  ): Promise<void>;
  remove(key: string, expectedVersion: number): Promise<void>;
}
export const runKey = (
  ownerId: string,
  storyId: string,
  mode: "play" | "simulation",
) => `${ownerId}:${storyId}:${mode}`;
