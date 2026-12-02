"use client";
import { useEffect, useState } from "react";

import { z } from "zod";
import { initialize } from "@/core";
import { preparePlayer } from "@/domains/player/model/source";
import { newPhone } from "@/domains/player/model/phone";
import { Player } from "@/domains/player/ui/player";
import type { LocalRun } from "@/domains/player/ports/run-repository";
import { playerRepository } from "@/infrastructure/indexed-db/player-repository";
import {
  additiveCompatibility,
  type Release,
} from "@/domains/publication/model/release";
import type { Locale } from "@/i18n/locales";
import { readCloud, cloudRequest } from "../model/cloud";
import {
  controlSchema,
  messagesSchema,
  restoreCheckpoint,
  forkRun,
} from "../model/checkpoint";
import { PublishedMediaContext } from "./media-context";
import { progressionCopy } from "./copy";
const remoteList = z.object({
  runs: z.array(
    z.object({
      id: z.uuid(),
      release_id: z.uuid(),
      head: z.number(),
      updated_at: z.string(),
    }),
  ),
});
export function PublishedLauncher({
  release,
  latest,
  ownerId,
  locale,
  runId,
}: {
  release: Release;
  latest: Release | null;
  ownerId: string;
  locale: Locale;
  runId: string | null;
}) {
  const t = progressionCopy(locale),
    [saved, setSaved] = useState<LocalRun | null>(null),
    [run, setRun] = useState<LocalRun | null>(null),
    [loaded, setLoaded] = useState(false),
    [updateReady, setUpdateReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const load = async () => {
      let id = runId;
      const local = await playerRepository.listPublished(ownerId);
      if (!id) {
        let remote: z.infer<typeof remoteList>["runs"] = [];
        try {
          remote = remoteList.parse(
            await cloudRequest(locale, `?releaseId=${release.id}`),
          ).runs;
        } catch {
          /* A loaded local game remains available without the network. */
        }
        id =
          remote.filter((r) => r.release_id === release.id)[0]?.id ??
          local
            .filter((r) => r.releaseId === release.id)
            .sort((a, b) => b.updatedAt - a.updatedAt)[0]?.runId ??
          null;
      }
      if (!id) return null;
      const key = `${ownerId}:${release.story_id}:published:${id}`,
        localRun = await playerRepository.load(key);
      const pending = await playerRepository.pending(key);
      if (localRun && pending.length) return localRun;
      try {
        const cloud = await readCloud(
          locale,
          ownerId,
          id,
          localRun ? localRun.version + 1 : 0,
        );
        const info = await playerRepository.syncInfo(key);
        if (!localRun || cloud.head !== info.head) {
          await playerRepository.adopt(
            cloud.run,
            cloud.head,
            localRun?.version ?? null,
          );
          return cloud.run;
        }
        return localRun;
      } catch (error) {
        if (localRun) return localRun;
        throw error;
      }
    };
    void load()
      .then(async (value) => {
        const ready = value
          ? (await playerRepository.pending(value.key)).length === 0 &&
            (await playerRepository.syncInfo(value.key)).head >= 0
          : false;
        if (active) {
          setUpdateReady(ready);
          setSaved(value);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setError(t.error);
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [ownerId, locale, release.id, release.story_id, runId, t.error]);
  async function start() {
    if (busy) return;
    setBusy(true);
    try {
      const content = preparePlayer(release.source, release.id);
      if (!content.ok) throw Error("incompatible");
      const id = crypto.randomUUID(),
        clock = { wallTimeMs: Date.now(), activeTimeMs: 0 },
        initial = initialize(content.value, {
          runId: id,
          mode: "play",
          seed: crypto.getRandomValues(new Uint32Array(1))[0] || 1,
          clock,
        });
      if (!initial.ok) throw Error("incompatible");
      const next: LocalRun = {
        key: `${ownerId}:${release.story_id}:published:${id}`,
        ownerId,
        published: true,
        releaseId: release.id,
        source: release.source,
        state: initial.value,
        phone: newPhone(),
        observedClock: clock,
        version: 0,
        updatedAt: clock.wallTimeMs,
      };
      await playerRepository.commit(null, next);
      setRun(next);
      window.history.replaceState(
        null,
        "",
        `/${locale}/releases/${release.id}?run=${id}`,
      );
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }
  async function migrate() {
    if (!saved || !latest || !window.confirm(t.updateConfirm)) return;
    setBusy(true);
    try {
      const next = forkRun(saved, crypto.randomUUID(), latest);
      await playerRepository.commit(null, next);
      window.location.assign(
        `/${locale}/releases/${latest.id}?run=${next.state.runId}`,
      );
    } catch {
      setError(t.noUpdate);
    } finally {
      setBusy(false);
    }
  }
  async function importSave(file: File) {
    if (file.size > 8 * 1024 * 1024) {
      setError(t.importError);
      return;
    }
    setBusy(true);
    try {
      const value = z
        .strictObject({
          saveVersion: z.literal(1),
          releaseId: z.literal(release.id),
          control: controlSchema,
          messages: messagesSchema,
        })
        .parse(JSON.parse(await file.text()));
      const original = restoreCheckpoint(
          value.control,
          value.messages,
          release,
          ownerId,
          0,
        ),
        next = forkRun(original, crypto.randomUUID());
      delete next.parentRunId;
      await playerRepository.commit(null, next);
      setRun(next);
      window.history.replaceState(
        null,
        "",
        `/${locale}/releases/${release.id}?run=${next.state.runId}`,
      );
    } catch {
      setError(t.importError);
    } finally {
      setBusy(false);
    }
  }
  if (run)
    return (
      <PublishedMediaContext value={run.releaseId}>
        <Player
          initial={run}
          locale={locale}
          onRestart={(current) => {
            setSaved(current);
            setRun(null);
          }}
        />
      </PublishedMediaContext>
    );
  const compatible =
    saved &&
    latest &&
    saved.state.status === "awaiting-content" &&
    !!latest.continuations[saved.state.continuationId ?? ""] &&
    additiveCompatibility(saved.source, latest.source);
  return (
    <section className="player-launch">
      <p className="player-eyebrow">
        {t.published} {release.number}
      </p>
      <h2>{release.source.story.metadata.title}</h2>
      <p>{release.source.story.metadata.synopsis}</p>
      {!loaded ? (
        <p role="status">{t.loading}</p>
      ) : (
        <div className="publication-actions">
          {saved && (
            <button
              className="player-primary"
              disabled={busy}
              onClick={() => setRun(saved)}
            >
              {t.resume}
            </button>
          )}
          {release.visibility !== "withdrawn" && (
            <button
              className="player-primary"
              disabled={busy}
              onClick={() => void start()}
            >
              {t.newRun}
            </button>
          )}
        </div>
      )}
      {release.visibility === "withdrawn" && <p>{t.withdrawn}</p>}
      {compatible && !updateReady && <p>{t.updateSync}</p>}
      {compatible && updateReady && (
        <div className="progress-update">
          <p>{t.updateNote}</p>
          <button
            className="player-primary"
            disabled={busy}
            onClick={() => void migrate()}
          >
            {t.update}
          </button>
        </div>
      )}
      {saved && latest && !compatible && <p>{t.noUpdate}</p>}
      {error && <p role="alert">{error}</p>}
      <details className="progress-import">
        <summary>{t.import}</summary>
        <p>{t.importNote}</p>
        <label>
          {t.import}
          <input
            type="file"
            accept="application/json,.json"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importSave(file);
              e.target.value = "";
            }}
          />
        </label>
      </details>
    </section>
  );
}
