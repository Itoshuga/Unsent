"use client";
import { useState, useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { SceneSession } from "../application/scene-session";
import type { StudioScene } from "../model/schema";
import type { RecoveryRecord } from "../model/save-queue";
import { studioRecovery } from "@/infrastructure/indexed-db/studio-recovery";
const receiptSchema = z.object({
  receipt: z.strictObject({
    storyId: z.uuid(),
    sceneId: z.string(),
    revision: z.number().int().nonnegative(),
    intentHash: z.string().regex(/^[0-9a-f]{64}$/),
  }),
});
export function useSceneSession(
  source: StudioScene,
  ownerId: string,
  locale: Locale,
) {
  const [session] = useState(
    () =>
      new SceneSession(source, ownerId, {
        id: () => crypto.randomUUID(),
        now: () => Date.now(),
        saveLocal: studioRecovery.save,
        removeLocal: studioRecovery.remove,
        send: async (request) => {
          const response = await fetch(
            `/${locale}/stories/${source.context.storyId}/studio/${source.scene.id}/document`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(request),
              signal: AbortSignal.timeout(25_000),
            },
          );
          const body: unknown = await response.json();
          if (!response.ok) {
            const error = z.object({ error: z.string() }).safeParse(body);
            throw new Error(error.success ? error.data.error : "offline");
          }
          const parsed = receiptSchema.safeParse(body);
          if (!parsed.success) throw Error("offline");
          return parsed.data.receipt;
        },
      }),
  );
  const view = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const [recovery, setRecovery] = useState<RecoveryRecord | null>(null),
    [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    studioRecovery
      .list(ownerId, source.context.storyId, source.scene.id)
      .then(async (rows) => {
        const candidate = rows.find(
          (r) => r.sessionId !== session.sessionId && !session.matches(r),
        );
        // Keep other tabs' records isolated. Only the chosen recovery is removed by its user.
        if (active) {
          setRecovery(candidate ?? null);
          setReady(true);
        }
      })
      .catch(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [session, ownerId, source.context.storyId, source.scene.id]);
  useEffect(() => {
    if (!ready || recovery || !view.dirty || view.status !== "ready") return;
    const timer = setTimeout(() => {
      void session.flush();
    }, 800);
    return () => clearTimeout(timer);
  }, [session, view.version, view.dirty, view.status, ready, recovery]);
  useEffect(() => {
    const online = () => {
      if (ready && !recovery && session.getSnapshot().status === "offline")
        void session.flush();
    };
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [session, ready, recovery]);
  async function resolveRecovery(restore: boolean) {
    if (!recovery) return true;
    const accepted = !restore || session.restore(recovery);
    if (!accepted) return false;
    await studioRecovery.remove(recovery.sessionId).catch(() => undefined);
    setRecovery(null);
    return true;
  }
  return { session, view, recovery, ready, resolveRecovery };
}
export function exportScene(
  source: StudioScene,
  document: unknown,
  properties?: unknown,
) {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          format: "unsent.scene-edit",
          version: 1,
          storyId: source.context.storyId,
          sceneId: source.scene.id,
          document,
          ...(properties ? { unappliedProperties: properties } : {}),
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob),
    link = window.document.createElement("a");
  link.href = url;
  link.download = `unsent-scene-${source.scene.id}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
