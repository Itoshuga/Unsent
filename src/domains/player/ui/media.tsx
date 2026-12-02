"use client";
/* Private processed images retain their authenticated endpoint; no public Storage URL. */
/* eslint-disable @next/next/no-img-element */
import { PublishedMediaContext } from "@/domains/progression/ui/media-context";
import { useContext, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/locales";
import type { PlayerSource } from "../model/source";
import { playerCopy } from "./copy";
export function MessageImage({
  assetId,
  altText,
  source,
  locale,
}: {
  assetId: string;
  altText: string;
  source: PlayerSource;
  locale: Locale;
}) {
  const [open, setOpen] = useState(false),
    [failed, setFailed] = useState(false),
    [attempt, setAttempt] = useState(0),
    dialog = useRef<HTMLDialogElement>(null),
    t = playerCopy(locale),
    asset = source.assets.find((a) => a.id === assetId),
    releaseId = useContext(PublishedMediaContext),
    url = releaseId
      ? `/${locale}/releases/${releaseId}/assets/${assetId}`
      : `/${locale}/stories/${source.story.storyId}/assets/${assetId}/file`;
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  return (
    <>
      {failed ? (
        <p role="status">
          {t.imageError}
          <button
            onClick={() => {
              setAttempt((n) => n + 1);
              setFailed(false);
            }}
          >
            {t.tryAgain}
          </button>
        </p>
      ) : (
        <button className="message-image" onClick={() => setOpen(true)}>
          <img
            key={attempt}
            src={url + `?variant=thumbnail&attempt=${attempt}`}
            width={asset?.width ?? 320}
            height={asset?.height ?? 240}
            loading="lazy"
            alt={altText}
            onError={() => setFailed(true)}
          />
        </button>
      )}
      <dialog
        ref={dialog}
        className="player-image-dialog"
        onCancel={(e) => {
          e.stopPropagation();
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      >
        <button autoFocus onClick={() => setOpen(false)}>
          {t.close}
        </button>
        {open && <img src={url + "?variant=image"} alt={altText} />}
      </dialog>
    </>
  );
}
