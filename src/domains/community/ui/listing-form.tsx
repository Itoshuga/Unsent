"use client";
import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/locales";
import type { Manage } from "../model/contracts";
import { communityCopy } from "./copy";
import { useCommunityMutation } from "./mutations";
export function ListingForm({
  data,
  storyId,
  locale,
}: {
  data: Manage;
  storyId: string;
  locale: Locale;
}) {
  const releases = data.releases.filter((r) => r.story_id === storyId),
    listing = data.listings.find((l) => l.story_id === storyId),
    t = communityCopy(locale),
    { send, busy, ready: interactive } = useCommunityMutation(locale);
  const [revision, setRevision] = useState(listing?.revision ?? 0),
    [releaseId, setReleaseId] = useState(
      listing?.release_id ??
        releases.find((r) => r.visibility === "unlisted")?.id ??
        releases[0]?.id ??
        "",
    ),
    [completion, setCompletion] = useState<"ongoing" | "completed">(
      listing?.completion ?? "ongoing",
    ),
    [duration, setDuration] = useState(
      listing?.duration_minutes?.toString() ?? "",
    ),
    [enabled, setEnabled] = useState(listing?.enabled ?? false);
  const current = releases.find((r) => r.id === releaseId),
    ready =
      !!data.profile?.enabled &&
      (current?.visibility === "unlisted" ||
        (!current && listing?.release_id === releaseId));
  return (
    <form
      className="community-listing-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const result = await send({
          kind: "listing",
          revision,
          storyId,
          releaseId,
          completion,
          durationMinutes: duration === "" ? null : Number(duration),
          enabled,
        });
        if (result?.revision) setRevision(result.revision);
      }}
    >
      <fieldset disabled={!interactive || busy}>
        <label>
          {t.version}
          <select
            aria-label={t.version}
            value={releaseId}
            onChange={(e) => setReleaseId(e.target.value)}
            required
          >
            {!releases.some((r) => r.id === releaseId) && listing && (
              <option value={listing.release_id}>{t.storedVersion}</option>
            )}
            {releases.map((r) => (
              <option key={r.id} value={r.id}>
                {r.metadata.title} · {t.publishedVersion} {r.number} ·{" "}
                {
                  {
                    private: t.privateVersion,
                    unlisted: t.sharedVersion,
                    withdrawn: t.withdrawnVersion,
                    blocked: t.blockedVersion,
                  }[r.visibility]
                }
              </option>
            ))}
          </select>
        </label>
        <div className="community-form-grid">
          <label>
            {t.completion}
            <select
              aria-label={t.completion}
              value={completion}
              onChange={(e) =>
                setCompletion(e.target.value as "ongoing" | "completed")
              }
            >
              <option value="ongoing">{t.ongoing}</option>
              <option value="completed">{t.completed}</option>
            </select>
          </label>
          <label>
            {t.duration}
            <input
              type="number"
              min={1}
              max={100000}
              step={1}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
        </div>
        {!data.profile?.enabled && <p>{t.profileRequired}</p>}
        {current?.visibility !== "unlisted" && (
          <p>
            {t.releaseRequired}{" "}
            <Link href={`/${locale}/stories/${storyId}/publication`}>
              {t.publications}
            </Link>
          </p>
        )}
        <label className="community-check">
          <input
            type="checkbox"
            checked={enabled}
            disabled={!ready && !enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          {t.listVisible}
        </label>
        <button
          className="button button-primary"
          type="submit"
          disabled={enabled && !ready}
        >
          {busy ? t.saving : t.saveListing}
        </button>
      </fieldset>
    </form>
  );
}
