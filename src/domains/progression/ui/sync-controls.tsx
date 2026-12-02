"use client";
import { canonicalJson } from "@/core/shared/json";
import { useEffect, useRef, useState } from "react";
import { playerRepository } from "@/infrastructure/indexed-db/player-repository";
import type { LocalRun } from "@/domains/player/ports/run-repository";
import type { Locale } from "@/i18n/locales";
import { forkRun, controlOf, messagesAfter } from "../model/checkpoint";
import { readCloud, sendBatch } from "../model/cloud";
import { progressionCopy } from "./copy";
export function exportSave(run: LocalRun) {
  const value = {
    saveVersion: 1,
    releaseId: run.releaseId,
    control: controlOf(run),
    messages: messagesAfter(run, 0),
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(value)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = `unsent-${run.state.runId}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
type Status =
  | "saved"
  | "syncing"
  | "synced"
  | "offline"
  | "unauthorized"
  | "conflict"
  | "unavailable";
export function SyncControls({
  run,
  locale,
}: {
  run: LocalRun;
  locale: Locale;
}) {
  const t = progressionCopy(locale),
    [status, setStatus] = useState<Status>("saved"),
    [proof, setProof] = useState(""),
    [resolving, setResolving] = useState(false),
    [retry, setRetry] = useState(0),
    working = useRef(false),
    latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  }, [run]);
  useEffect(() => {
    let active = true,
      nextAt = 0,
      backoff = 1000,
      conflicted = false;
    const sync = async () => {
      if (!active || working.current || conflicted || Date.now() < nextAt)
        return;
      working.current = true;
      try {
        if (!navigator.onLine) {
          if (active) setStatus("offline");
          return;
        }
        const perform = async () => {
          const batches = await playerRepository.pending(run.key);
          if (!batches.length) {
            const info = await playerRepository.syncInfo(run.key);
            if (active) {
              setProof(`${info.sequence ?? -1}:${info.phoneHash ?? ""}`);
              setStatus("synced");
            }
            return;
          }
          if (active) setStatus("syncing");
          for (const batch of batches) {
            if (!active) return;
            const head = await sendBatch(locale, batch);
            if (!active) return;
            await playerRepository.acknowledge(batch, head);
          }
          backoff = 1000;
          nextAt = 0;
          const info = await playerRepository.syncInfo(run.key);
          if (active)
            setProof(`${info.sequence ?? -1}:${info.phoneHash ?? ""}`);
          if (active)
            setStatus(
              (await playerRepository.pending(run.key)).length
                ? "saved"
                : "synced",
            );
        };
        if (navigator.locks)
          await navigator.locks.request(`unsent-sync:${run.key}`, perform);
        else await perform();
      } catch (error) {
        const code = error instanceof Error ? error.message : "unavailable";
        if (code === "conflict") conflicted = true;
        nextAt = Date.now() + backoff + Math.random() * 500;
        backoff = Math.min(backoff * 2, 30000);
        if (active)
          setStatus(
            code === "conflict"
              ? "conflict"
              : code === "unauthorized"
                ? "unauthorized"
                : navigator.onLine
                  ? "unavailable"
                  : "offline",
          );
      } finally {
        working.current = false;
      }
    };
    const wake = () => {
      nextAt = 0;
      void sync();
    };
    void sync();
    const timer = setInterval(() => void sync(), 1000);
    window.addEventListener("online", wake);
    window.addEventListener("focus", wake);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("online", wake);
      window.removeEventListener("focus", wake);
    };
  }, [run.key, locale, retry]);
  async function resolve(remote: boolean) {
    if (resolving) return;
    if (remote && !window.confirm(t.remoteConfirm)) return;
    setResolving(true);
    try {
      const current = await playerRepository.load(latest.current.key);
      if (!current) throw Error("incompatible");
      if (remote) {
        const cloud = await readCloud(
          locale,
          current.ownerId,
          current.state.runId,
          current.version + 1,
        );
        await playerRepository.adopt(cloud.run, cloud.head, current.version);
        window.location.reload();
      } else {
        const next = forkRun(current, crypto.randomUUID());
        await playerRepository.commit(null, next);
        window.location.assign(
          `/${locale}/releases/${next.releaseId}?run=${next.state.runId}`,
        );
      }
    } catch {
      setStatus("unavailable");
    } finally {
      setResolving(false);
    }
  }
  const displayed =
    status === "synced" &&
    proof !== `${run.state.lastSequence}:${canonicalJson(run.phone)}`
      ? "saved"
      : status;
  return (
    <aside className="progress-sync" aria-label={t.saves}>
      <p role="status" data-sync-status={displayed}>
        {t[displayed]}
      </p>
      {status === "conflict" ? (
        <div>
          <button disabled={resolving} onClick={() => void resolve(true)}>
            {t.remote}
          </button>
          <button disabled={resolving} onClick={() => void resolve(false)}>
            {t.fork}
          </button>
        </div>
      ) : displayed !== "synced" && displayed !== "syncing" ? (
        <button onClick={() => setRetry((n) => n + 1)}>{t.retry}</button>
      ) : null}
      <button onClick={() => exportSave(latest.current)}>{t.export}</button>
    </aside>
  );
}
