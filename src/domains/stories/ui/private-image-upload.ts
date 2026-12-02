import type { Locale } from "@/i18n/locales";
import type { StoryError } from "../model/faults";
import { draftAssetSchema } from "../model/schema";
import { storyCopy } from "./copy";
import type { ImageSelection } from "./inline-image-field";
export class ImageUploadFault extends Error {
  constructor(readonly code: StoryError) {
    super(code);
  }
}
export async function uploadPrivateImage({
  locale,
  storyId,
  revision,
  commandId,
  selection,
  scene,
}: {
  locale: Locale;
  storyId: string;
  revision: number;
  commandId: string;
  selection: ImageSelection;
  scene?: { id: string; fingerprint: string };
}) {
  const payload = new FormData(),
    t = storyCopy(locale);
  payload.set("file", selection.file);
  payload.set("label", selection.label);
  payload.set("altText", selection.altText);
  payload.set("rightsBasis", selection.rightsBasis);
  payload.set("source", selection.source);
  payload.set("commandId", commandId);
  payload.set("revision", String(revision));
  if (scene) {
    payload.set("sceneId", scene.id);
    payload.set("sceneFingerprint", scene.fingerprint);
  }
  const response = await fetch(`/${locale}/stories/${storyId}/assets/upload`, {
    method: "POST",
    body: payload,
    signal: AbortSignal.timeout(45_000),
  });
  const data: unknown = await response.json();
  if (!response.ok) {
    const code =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof data.error === "string" &&
      Object.hasOwn(t.errors, data.error)
        ? (data.error as StoryError)
        : "unavailable";
    throw new ImageUploadFault(code);
  }
  if (
    !data ||
    typeof data !== "object" ||
    !("asset" in data) ||
    !("revision" in data) ||
    typeof data.revision !== "number" ||
    !Number.isSafeInteger(data.revision) ||
    data.revision < revision
  )
    throw new ImageUploadFault("unavailable");
  return { asset: draftAssetSchema.parse(data.asset), revision: data.revision };
}
