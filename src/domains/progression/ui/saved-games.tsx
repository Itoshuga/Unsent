"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/locales";
import { playerRepository } from "@/infrastructure/indexed-db/player-repository";
import type { LocalRun } from "@/domains/player/ports/run-repository";
import { progressionCopy } from "./copy";
import { exportSave } from "./sync-controls";
export interface SavedGameRow {
  id: string;
  releaseId: string;
  updatedAt: string;
  title: string;
}
export function SavedGames({
  ownerId,
  locale,
  remote,
}: {
  ownerId: string;
  locale: Locale;
  remote: SavedGameRow[];
}) {
  const t = progressionCopy(locale),
    [local, setLocal] = useState<LocalRun[]>([]),
    [archives, setArchives] = useState<LocalRun[]>([]),
    [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void Promise.all([
      playerRepository
        .listPublished(ownerId)
        .then(async (rows) =>
          Promise.all(rows.map((r) => playerRepository.load(r.key))),
        ),
      playerRepository.archives(ownerId),
    ])
      .then(([runs, saved]) => {
        if (active) {
          setLocal(runs.filter((r): r is LocalRun => r !== null));
          setArchives(saved);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [ownerId]);
  const merged = new Map(
    remote.map((r) => [r.id, { ...r, local: false, cloud: true }]),
  );
  for (const r of local) {
    const old = merged.get(r.state.runId);
    merged.set(r.state.runId, {
      id: r.state.runId,
      releaseId: r.releaseId,
      updatedAt: new Date(
        Math.max(r.updatedAt, Date.parse(old?.updatedAt ?? "1970-01-01")),
      ).toISOString(),
      title: r.source.story.metadata.title,
      local: true,
      cloud: !!old,
    });
  }
  return (
    <>
      <div className="saved-game-list">
        {!merged.size && <p>{t.noRuns}</p>}
        {[...merged.values()]
          .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
          .map((r) => (
            <article key={r.id}>
              <div>
                <h2>{r.title}</h2>
                <p>
                  {new Date(r.updatedAt).toLocaleString(
                    locale === "fr" ? "fr-FR" : "en-GB",
                    { timeZone: "Europe/Paris" },
                  )}{" "}
                  ·{" "}
                  {[r.local ? t.local : null, r.cloud ? t.cloud : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Link
                className="button button-primary"
                href={`/${locale}/releases/${r.releaseId}?run=${r.id}`}
              >
                {t.resume}
              </Link>
            </article>
          ))}
      </div>
      {error && <p role="alert">{t.error}</p>}
      {archives.length > 0 && (
        <details className="progress-import">
          <summary>
            {t.archived} ({archives.length})
          </summary>
          {archives.map((r) => (
            <article className="publication-release" key={r.key}>
              <p>
                {r.source.story.metadata.title} ·{" "}
                {new Date(r.updatedAt).toLocaleString(locale, {
                  timeZone: "Europe/Paris",
                })}
              </p>
              <button
                className="button button-quiet"
                onClick={() => exportSave(r)}
              >
                {t.export}
              </button>
            </article>
          ))}
        </details>
      )}
      {remote.length >= 100 && (
        <p className="muted">
          {locale === "fr"
            ? "Les 100 parties distantes les plus récentes sont affichées. Chaque lien de version publiée permet aussi de reprendre sa dernière partie."
            : "The 100 most recent remote games are shown. Each published version link also lets you resume its latest game."}
        </p>
      )}
      <p className="muted">{t.signOutNote}</p>
    </>
  );
}
