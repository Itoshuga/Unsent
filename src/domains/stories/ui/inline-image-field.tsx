"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Upload, X } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { DraftAsset } from "../model/schema";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
import "./inline-image-field.css";

export interface ImageContext {
  storyId: string;
  revision: number;
  assets: readonly DraftAsset[];
}
export interface ImageSelection {
  file: File;
  label: string;
  altText: string;
  rightsBasis: string;
  source: string;
}
export function InlineImageField({
  id,
  locale,
  context,
  value,
  selection,
  onChange,
  onSelection,
  allowReuse = true,
}: {
  id: string;
  locale: Locale;
  context: ImageContext;
  value: string;
  selection?: ImageSelection | undefined;
  onChange: (value: string) => void;
  onSelection: (value: ImageSelection | undefined) => void;
  allowReuse?: boolean;
}) {
  const t = workspaceCopy(locale),
    common = storyCopy(locale),
    input = useRef<HTMLInputElement>(null),
    blob = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null),
    [reuse, setReuse] = useState(false);
  useEffect(
    () => () => {
      if (blob.current) URL.revokeObjectURL(blob.current);
    },
    [],
  );
  const asset = context.assets.find(
    (a) => a.id === value && a.state === "ready",
  );
  const src = selection
    ? preview
    : asset
      ? `/${locale}/stories/${context.storyId}/assets/${asset.id}/file?variant=thumbnail`
      : null;
  const update = (patch: Partial<ImageSelection>) => {
    if (selection) onSelection({ ...selection, ...patch });
  };
  return (
    <div className="inline-image-field">
      <div className="inline-image-preview">
        {src ? (
          <Image
            src={src}
            alt={selection?.altText || asset?.altText || ""}
            fill
            unoptimized
            sizes="320px"
          />
        ) : (
          <ImagePlus size={30} strokeWidth={1.4} aria-hidden="true" />
        )}
      </div>
      <div className="inline-image-controls">
        <input
          ref={input}
          id={id}
          type="file"
          tabIndex={-1}
          accept="image/jpeg,image/png,image/webp"
          className="inline-image-file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (blob.current) URL.revokeObjectURL(blob.current);
            blob.current = URL.createObjectURL(file);
            setPreview(blob.current);
            onChange("");
            onSelection({
              file,
              label:
                file.name.replace(/\.[^.]+$/, "").slice(0, 200) || common.file,
              altText: "",
              rightsBasis: "original",
              source: "",
            });
          }}
        />
        <button
          type="button"
          className="project-button"
          onClick={() => input.current?.click()}
        >
          <Upload size={15} aria-hidden="true" />
          {src ? t.replaceImage : t.importImage}
        </button>
        {allowReuse && !!context.assets.some((a) => a.state === "ready") && (
          <button
            type="button"
            className="project-text-button"
            onClick={() => setReuse(!reuse)}
            aria-expanded={reuse}
          >
            {t.reuseImage}
          </button>
        )}
        {src && (
          <button
            type="button"
            className="project-text-button"
            onClick={() => {
              onChange("");
              onSelection(undefined);
              if (input.current) input.current.value = "";
            }}
          >
            <X size={13} aria-hidden="true" />
            {t.removeImage}
          </button>
        )}
        <p className="field-hint">{selection ? t.selectedFile : t.imageHint}</p>
      </div>
      {reuse && (
        <div className="inline-image-existing">
          <label htmlFor={`${id}-existing`}>{t.existingImages}</label>
          <select
            id={`${id}-existing`}
            value={value}
            onChange={(e) => {
              onSelection(undefined);
              onChange(e.target.value);
            }}
          >
            <option value="">{t.noImage}</option>
            {context.assets
              .filter((a) => a.state === "ready")
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
          </select>
        </div>
      )}
      {selection && (
        <div className="inline-image-metadata">
          <div className="field">
            <label htmlFor={`${id}-alt`}>{t.imageDescription}</label>
            <input
              id={`${id}-alt`}
              required
              maxLength={500}
              value={selection.altText}
              onChange={(e) => update({ altText: e.target.value })}
            />
            <p className="field-hint">{t.imageDescriptionHint}</p>
          </div>
          <details>
            <summary>{t.imageDetails}</summary>
            <div className="field">
              <label htmlFor={`${id}-label`}>{t.imageLabel}</label>
              <input
                id={`${id}-label`}
                required
                maxLength={200}
                value={selection.label}
                onChange={(e) => update({ label: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor={`${id}-rights`}>{t.imageRights}</label>
              <select
                id={`${id}-rights`}
                value={selection.rightsBasis}
                onChange={(e) => update({ rightsBasis: e.target.value })}
              >
                <option value="original">{common.original}</option>
                <option value="licensed">{common.licensed}</option>
                <option value="public-domain">{common.publicDomain}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${id}-source`}>{t.imageSource}</label>
              <input
                id={`${id}-source`}
                maxLength={2000}
                value={selection.source}
                onChange={(e) => update({ source: e.target.value })}
              />
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
