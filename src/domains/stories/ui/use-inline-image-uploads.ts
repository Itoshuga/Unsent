"use client";
import { useRef, useState } from "react";
import type { Locale } from "@/i18n/locales";
import type { ImageContext, ImageSelection } from "./inline-image-field";
import { uploadPrivateImage } from "./private-image-upload";
export function useInlineImageUploads(
  locale: Locale,
  imageContext?: ImageContext,
) {
  const [images, setImages] = useState<
    Record<string, ImageSelection | undefined>
  >({});
  const imageRevision = useRef(imageContext?.revision ?? 0);
  const imageUploads = useRef<
    Record<
      string,
      {
        file: File;
        signature: string;
        commandId: string;
        base: number;
        assetId?: string;
        revision?: number;
      }
    >
  >({});
  async function uploadImages(form: FormData) {
    if (imageContext) {
      for (const [name, image] of Object.entries(images)) {
        if (!image) continue;
        const signature = JSON.stringify([
          image.label,
          image.altText,
          image.rightsBasis,
          image.source,
        ]);
        let upload = imageUploads.current[name];
        if (
          !upload ||
          upload.file !== image.file ||
          upload.signature !== signature
        ) {
          upload = {
            file: image.file,
            signature,
            commandId: crypto.randomUUID(),
            base: imageRevision.current,
          };
          imageUploads.current[name] = upload;
        }
        if (!upload.assetId) {
          const { asset, revision } = await uploadPrivateImage({
            locale,
            storyId: imageContext.storyId,
            revision: upload.base,
            commandId: upload.commandId,
            selection: image,
          });
          upload.assetId = asset.id;
          upload.revision = revision;
          imageRevision.current = revision;
        }
        form.set(name, upload.assetId!);
      }
      const completed = Object.values(imageUploads.current)
        .filter((upload) => upload.assetId && upload.revision !== undefined)
        .sort((a, b) => (b.revision ?? 0) - (a.revision ?? 0))[0];
      if (completed) {
        form.set("__imageCommand", completed.commandId);
        form.set("__imageRevision", String(completed.revision));
      }
    }
  }
  return { images, setImages, uploadImages };
}
