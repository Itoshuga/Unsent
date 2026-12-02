import "server-only";
import { createHash } from "node:crypto";
import { canonicalJson } from "@/core/shared/json";
import type { Draft, IdFactory } from "@/domains/stories/model/schema";

export const intentHash = (input: unknown): string =>
  createHash("sha256").update(canonicalJson(input)).digest("hex");
// Uploads may add resources, but may never silently replace concurrent edits.
export const draftContentHash = (draft: Draft): string =>
  intentHash({ ...draft, revision: 0, assets: [] });
// Replaying a command must allocate the same entity IDs, including concurrent retries.
export function commandIds(commandId: string): IdFactory {
  let ordinal = 0;
  return () => {
    const bytes = createHash("sha256")
      .update(`${commandId}:${++ordinal}`)
      .digest()
      .subarray(0, 16);
    bytes[6] = (bytes[6]! & 0x0f) | 0x80;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = bytes.toString("hex");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
}
