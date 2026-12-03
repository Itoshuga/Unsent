"use client";
import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/locales";
import type { Manage } from "../model/contracts";
import { communityCopy } from "./copy";
import { useCommunityMutation } from "./mutations";
export function CommunityProfileForm({
  profile,
  locale,
}: {
  profile: Manage["profile"];
  locale: Locale;
}) {
  const t = communityCopy(locale),
    { send, busy, ready } = useCommunityMutation(locale),
    [revision, setRevision] = useState(profile?.revision ?? 0),
    [handle, setHandle] = useState(profile?.handle ?? ""),
    [name, setName] = useState(profile?.display_name ?? ""),
    [biography, setBiography] = useState(profile?.biography ?? ""),
    [enabled, setEnabled] = useState(profile?.enabled ?? false);
  return (
    <section className="community-panel" id="profile">
      <h2>{t.profileTitle}</h2>
      <p>{t.profileIntro}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const result = await send({
            kind: "profile",
            revision,
            handle,
            displayName: name,
            biography,
            enabled,
          });
          if (result?.revision) setRevision(result.revision);
        }}
      >
        <fieldset disabled={!ready || busy}>
          <label>
            {t.handle}
            <input
              name="handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              minLength={3}
              maxLength={30}
              pattern="[a-z][a-z0-9_]{2,29}"
              autoCapitalize="off"
              spellCheck={false}
              required
              aria-describedby="community-handle-hint"
            />
          </label>
          <p className="muted" id="community-handle-hint">
            {t.handleHint}
          </p>
          <label>
            {t.displayName}
            <input
              name="displayName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              required
            />
          </label>
          <label>
            {t.biography}
            <textarea
              name="biography"
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              maxLength={1000}
              rows={4}
            />
          </label>
          <label className="community-check">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            {t.profileVisible}
          </label>
          {profile && profile.revision !== revision && <p>{t.changed}</p>}
          <div className="community-actions">
            <button className="button button-primary" type="submit">
              {busy ? t.saving : t.saveProfile}
            </button>
            {profile?.enabled && (
              <Link
                className="button button-quiet"
                href={`/${locale}/community/creators/${profile.handle}`}
              >
                {t.viewProfile}
              </Link>
            )}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
