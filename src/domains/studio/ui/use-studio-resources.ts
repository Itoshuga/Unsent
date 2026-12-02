"use client";
import { useState, useRef } from "react";
import { canonicalJson } from "@/core/shared/json";
import type { Locale } from "@/i18n/locales";
import type { SceneSession } from "../application/scene-session";
import { studioMediaSnapshot } from "../model/media-snapshot";
import { uploadPrivateImage } from "@/domains/stories/ui/private-image-upload";
import type { ImageUploadHandler } from "./blocks/shared";
import {
  browserHash,
  requestStudioResource,
  type ResourceRequest,
  type StudioResourceCommand,
} from "./resource-commands";
export function useStudioResources(session: SceneSession, locale: Locale) {
  const [importingImage, setImportingImage] = useState(false);
  const uploadImage: ImageUploadHandler = async (selection, commandId) => {
    setImportingImage(true);
    try {
      return await session.importResource(async (revision, current, base) => {
        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(studioMediaSnapshot(current, base)),
        );
        const fingerprint = Array.from(new Uint8Array(digest))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");
        return uploadPrivateImage({
          locale,
          storyId: session.source.context.storyId,
          revision,
          commandId,
          selection,
          scene: { id: session.source.scene.id, fingerprint },
        });
      });
    } finally {
      setImportingImage(false);
    }
  };
  const resourceOperation = useRef<{
    signature: string;
    request?: ResourceRequest;
  } | null>(null);
  async function resourceCommand(command: StudioResourceCommand) {
    const signature = canonicalJson(command);
    if (resourceOperation.current?.signature !== signature)
      resourceOperation.current = { signature };
    const operation = resourceOperation.current;
    const result = await session.changeResources(
      async (revision, current, base) => {
        operation.request ??= {
          commandId: crypto.randomUUID(),
          expectedRevision: revision,
          fingerprint: await browserHash(studioMediaSnapshot(current, base)),
          documentFingerprint: await browserHash(canonicalJson(base)),
          command,
        };
        return requestStudioResource(
          locale,
          current.context.storyId,
          current.scene.id,
          operation.request,
        );
      },
    );
    resourceOperation.current = null;
    return result;
  }
  return { importingImage, uploadImage, resourceCommand };
}
