import type { Draft } from "../model/schema";
import type { DraftPatch } from "../model/patch";

export interface StoryCursor {
  readonly updatedAt: string;
  readonly id: string;
}
export interface StorySummary {
  readonly id: string;
  readonly title: string;
  readonly language: string;
  readonly revision: number;
  readonly state: "active" | "deleting";
  readonly updatedAt: string;
  readonly coverAssetId: string | null;
  readonly chapterCount: number;
}
export interface StoryPage {
  readonly stories: readonly StorySummary[];
  readonly next: StoryCursor | null;
}
export interface WriteReceipt {
  readonly storyId: string;
  readonly revision: number;
  readonly intentHash?: string | undefined;
}
export interface StoryRepository {
  list(cursor?: StoryCursor): Promise<StoryPage>;
  load(storyId: string): Promise<Draft | null>;
  receipt(
    commandId: string,
    storyId: string,
    intentHash: string,
  ): Promise<WriteReceipt | null>;
  save(input: {
    storyId: string;
    commandId: string;
    expectedRevision: number;
    patch: DraftPatch;
    intentHash: string;
    create?: boolean;
  }): Promise<WriteReceipt>;
  duplicate(input: {
    storyId: string;
    targetId: string;
    commandId: string;
    expectedRevision: number;
    title: string;
  }): Promise<WriteReceipt>;
}
