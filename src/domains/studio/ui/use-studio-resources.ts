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
export function useStudioResources(
  session: SceneSession,
  locale: Locale,
  onDeparture: () => void,
) {
  const [importingImage, setImportingImage] = useState(false);
  const [projectBusy, setProjectBusy] = useState(false);
  const [collapsedChapters, setCollapsedChapters] = useState(
    () =>
      new Set(
        session.source.context.chapters
          .filter((chapter) => chapter.id !== session.source.chapterId)
          .map((chapter) => chapter.id),
      ),
  );
  function setChapterOpen(id: string, open: boolean) {
    setCollapsedChapters((previous) => {
      const isOpen = !previous.has(id);
      if (isOpen === open) return previous;
      const next = new Set(previous);
      if (open) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const uploadImage: ImageUploadHandler = async (selection, commandId) => {
    setImportingImage(true);
    try {
      return await session.importResource(async (revision, current, base) => {
        const fingerprint = await browserHash(
          studioMediaSnapshot(current, base),
        );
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
    setProjectBusy(true);
    try {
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
        command.type.startsWith("scene.") ||
          command.type.startsWith("chapter."),
      );
      resourceOperation.current = null;
      if (
        command.type === "scene.create" ||
        command.type === "scene.update" ||
        command.type === "scene.place"
      )
        setChapterOpen(command.chapterId, true);
      if (!result) {
        const current = session.source;
        const next = current.context.chapters
          .filter(
            (c) => command.type !== "chapter.delete" || c.id !== command.id,
          )
          .flatMap((c) => c.scenes)
          .find((s) => s.id !== current.scene.id);
        const project = `/${locale}/stories/${current.context.storyId}`;
        onDeparture();
        window.location.replace(
          next
            ? `${project}/studio/${next.id}?panel=scenes`
            : `${project}?view=chapters`,
        );
      }
      return result;
    } catch (error) {
      // A refused edit may become valid after a block changes. Lost replies must keep the original receipt.
      if (
        error instanceof Error &&
        [
          "referenced",
          "invalid",
          "player_protected",
          "limit",
          "media_pending",
        ].includes(error.message)
      )
        resourceOperation.current = null;
      throw error;
    } finally {
      setProjectBusy(false);
    }
  }
  return {
    importingImage,
    uploadImage,
    resourceCommand,
    projectBusy,
    collapsedChapters,
    setChapterOpen,
  };
}
