import { studioSceneSchema } from "../model/schema";
import type { DraftCommand } from "@/domains/stories/model/schema";
import type { Locale } from "@/i18n/locales";
export type StudioResourceCommand = Extract<
  DraftCommand,
  { type: "character.save" | "conversation.save" }
>;
export interface ResourceRequest {
  commandId: string;
  expectedRevision: number;
  fingerprint: string;
  documentFingerprint: string;
  command: StudioResourceCommand;
}
export async function browserHash(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
export async function requestStudioResource(
  locale: Locale,
  storyId: string,
  sceneId: string,
  input: ResourceRequest,
) {
  const response = await fetch(
    `/${locale}/stories/${storyId}/studio/${sceneId}/resources`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(25000),
    },
  );
  const data: unknown = await response.json();
  if (!response.ok) {
    const code =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : "unavailable";
    throw new Error(code);
  }
  if (!data || typeof data !== "object" || !("source" in data))
    throw new Error("unavailable");
  return studioSceneSchema.parse(data.source);
}
