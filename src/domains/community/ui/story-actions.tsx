"use client";
import { useState } from "react";
import { Heart, Bookmark } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { LibraryRow, StoryDetail } from "../model/contracts";
import { communityCopy } from "./copy";
import { useCommunityMutation } from "./mutations";
export function StoryActions({
  detail,
  ownerId,
  locale,
}: {
  detail: StoryDetail;
  ownerId: string;
  locale: Locale;
}) {
  const t = communityCopy(locale),
    { send, busy, ready } = useCommunityMutation(locale),
    [rating, setRating] = useState(detail.rating?.toString() ?? ""),
    favorite = detail.shelf?.favorite ?? false,
    later = detail.shelf?.read_later ?? false;
  return (
    <div className="community-reader-actions">
      <div className="community-actions">
        <button
          className="button button-quiet"
          type="button"
          disabled={!ready || busy}
          aria-pressed={favorite}
          onClick={() =>
            void send({
              kind: "shelf",
              storyId: detail.card.storyId,
              field: "favorite",
              value: !favorite,
            })
          }
        >
          <Heart
            size={17}
            fill={favorite ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {favorite ? t.unfavorite : t.favorite}
        </button>
        <button
          className="button button-quiet"
          type="button"
          disabled={!ready || busy}
          aria-pressed={later}
          onClick={() =>
            void send({
              kind: "shelf",
              storyId: detail.card.storyId,
              field: "readLater",
              value: !later,
            })
          }
        >
          <Bookmark
            size={17}
            fill={later ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {later ? t.unlater : t.later}
        </button>
      </div>
      {detail.card.ownerId === ownerId ? (
        <p className="muted">{t.ownRating}</p>
      ) : !detail.hasPlayed ? (
        <p className="muted">{t.afterPlaying}</p>
      ) : (
        <form
          className="community-rating-form"
          onSubmit={async (e) => {
            e.preventDefault();
            await send({
              kind: "rating",
              storyId: detail.card.storyId,
              value: rating ? Number(rating) : null,
            });
          }}
        >
          <fieldset disabled={!ready || busy}>
            <label>
              {t.myRating}
              <select
                aria-label={t.myRating}
                value={rating}
                onChange={(e) => setRating(e.target.value)}
              >
                <option value="">{t.noRating}</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </label>
            <button className="button button-quiet" type="submit">
              {t.saveRating}
            </button>
          </fieldset>
          <p className="muted">{t.privateRating}</p>
        </form>
      )}
    </div>
  );
}
export function LibraryActions({
  row,
  locale,
}: {
  row: LibraryRow;
  locale: Locale;
}) {
  const { send, busy, ready } = useCommunityMutation(locale),
    t = communityCopy(locale);
  return (
    <div className="community-library-remove">
      {row.favorite && (
        <button
          type="button"
          className="community-text-button"
          disabled={!ready || busy}
          onClick={() =>
            void send({
              kind: "shelf",
              storyId: row.storyId,
              field: "favorite",
              value: false,
            })
          }
        >
          {t.unfavorite}
        </button>
      )}
      {row.readLater && (
        <button
          type="button"
          className="community-text-button"
          disabled={!ready || busy}
          onClick={() =>
            void send({
              kind: "shelf",
              storyId: row.storyId,
              field: "readLater",
              value: false,
            })
          }
        >
          {t.unlater}
        </button>
      )}
    </div>
  );
}
