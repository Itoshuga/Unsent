"use client";
import { useEffect, useState } from "react";
import { initialize, type Diagnostic } from "@/core";
import { preparePlayer, type PlayerSource } from "../model/source";
import { newPhone } from "../model/phone";
import { runKey, type LocalRun } from "../ports/run-repository";
import { playerRepository } from "@/infrastructure/indexed-db/player-repository";
import type { Locale } from "@/i18n/locales";
import { conversationDiagnostics, playerCopy } from "./copy";
import { Player } from "./player";
export function PlayerLauncher({
  source,
  ownerId,
  locale,
  mode,
  diagnostics = [],
  storyId,
}: {
  source: PlayerSource | null;
  storyId?: string;
  ownerId: string;
  locale: Locale;
  mode: "play" | "simulation";
  diagnostics?: readonly Diagnostic[];
}) {
  const [loaded, setLoaded] = useState(false),
    [saved, setSaved] = useState<LocalRun | null>(null),
    [run, setRun] = useState<LocalRun | null>(null),
    [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    t = playerCopy(locale);
  const diagnosticText: Readonly<Record<string, string>> = {
    ...conversationDiagnostics(locale),
    "studio.block_incomplete": t.incomplete,
  };
  const id = source?.story.storyId ?? storyId;
  const key = id ? runKey(ownerId, id, mode) : null;
  useEffect(() => {
    let active = true;
    if (!key) return;
    playerRepository
      .load(key)
      .then((r) => {
        if (active) {
          setSaved(r);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setError("incompatible");
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [key]);
  async function start() {
    if (!source || busy) return;
    if (saved && !window.confirm(t.resetConfirm)) return;
    setBusy(true);
    try {
      const releaseId = crypto.randomUUID(),
        content = preparePlayer(source, releaseId);
      if (!content.ok) throw Error("incompatible");
      const clock = { wallTimeMs: Date.now(), activeTimeMs: 0 },
        initial = initialize(content.value, {
          runId: crypto.randomUUID(),
          mode,
          seed: crypto.getRandomValues(new Uint32Array(1))[0] || 1,
          clock,
          ...(mode === "simulation" && source.simulationStart
            ? { startAt: source.simulationStart }
            : {}),
        });
      if (!initial.ok) throw Error("incompatible");

      const next: LocalRun = {
        key: key!,
        ownerId,
        source,
        releaseId,
        state: initial.value,
        observedClock: clock,
        phone: {
          ...newPhone(),
          ...(saved
            ? {
                textSize: saved.phone.textSize,
                reduceMotion: saved.phone.reduceMotion,
                sound: saved.phone.sound,
              }
            : {}),
        },
        version: saved ? saved.version + 1 : 0,
        updatedAt: clock.wallTimeMs,
      };
      await playerRepository.commit(saved?.version ?? null, next);
      setRun(next);
    } catch {
      setError("storage");
    } finally {
      setBusy(false);
    }
  }
  if (run)
    return (
      <Player
        key={run.state.runId}
        initial={run}
        locale={locale}
        onRestart={(current) => {
          setSaved(current);
          setRun(null);
        }}
      />
    );
  return (
    <section className="player-launch">
      <p className="player-eyebrow">
        {mode === "simulation" ? t.simulation : t.preview}
      </p>
      <h2>{source?.story.metadata.title ?? t.invalid}</h2>
      <p>{t.privateNote}</p>
      {!source && saved && (
        <button className="player-primary" onClick={() => setRun(saved)}>
          {t.resume}
        </button>
      )}
      {!source ? (
        <>
          <p role="alert">{t.invalid}</p>
          <ul>
            {diagnostics.slice(0, 30).map((d, i) => (
              <li key={i}>
                {diagnosticText[d.code] ? (
                  <span>{diagnosticText[d.code]}</span>
                ) : (
                  <code>{d.code}</code>
                )}
                {d.address && (
                  <span>
                    {" "}
                    · {d.address.sceneId}/{d.address.blockId}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : !loaded ? (
        <p role="status">{t.loading}</p>
      ) : (
        <>
          {error && (
            <p role="alert">
              {error === "incompatible" ? t.incompatible : t.storage}
            </p>
          )}
          {saved && (
            <>
              <p>{t.savedRevision}</p>
              <p>
                {saved.source.story.metadata.title} · v
                {saved.source.story.draftRevision}
              </p>
              <button className="player-primary" onClick={() => setRun(saved)}>
                {t.resume}
              </button>
            </>
          )}
          <button
            disabled={busy || error === "incompatible"}
            className="player-primary"
            onClick={() => void start()}
          >
            {saved ? t.restart : t.start}
          </button>
        </>
      )}
      <p className="player-muted">{t.savedTest}</p>
    </section>
  );
}
