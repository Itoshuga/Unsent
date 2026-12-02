"use client";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  playerSourceSchema,
  type PlayerSource,
} from "@/domains/player/model/source";
import { PlayerLauncher } from "@/domains/player/ui/launcher";
import { playerCopy } from "@/domains/player/ui/copy";
import type { Diagnostic } from "@/core";
import type { StudioEditor } from "./use-studio-editor";
export function StudioPreview({
  editor,
  ownerId,
  onClose,
}: {
  editor: StudioEditor;
  ownerId: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [scope, setScope] = useState("scene"),
    [result, setResult] = useState<{
      source: PlayerSource | null;
      diagnostics: readonly Diagnostic[];
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [generation, setGeneration] = useState(0),
    t = playerCopy(editor.locale);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  async function launch() {
    if (busy) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      await editor.session.flush();
      const view = editor.session.getSnapshot();
      if (view.dirty || view.localPending) throw Error(t.saveNeeded);
      const query = new URLSearchParams({
        scope,
        revision: String(view.revision),
        chapterId: editor.source.chapterId,
        sceneId: editor.source.scene.id,
        blockId: editor.selected?.id ?? "",
      });
      const response = await fetch(
        `/${editor.locale}/stories/${editor.source.context.storyId}/player-source?${query}`,
        { cache: "no-store" },
      );
      const body: unknown = await response.json();
      if (!response.ok)
        throw Error(response.status === 409 ? t.saveNeeded : t.invalid);
      const parsed = z
        .object({
          source: playerSourceSchema.nullable(),
          diagnostics: z
            .array(
              z.object({
                code: z.string(),
                severity: z.enum(["error", "warning"]),
                path: z.array(z.union([z.string(), z.number()])),
                address: z
                  .object({
                    chapterId: z.string(),
                    sceneId: z.string(),
                    blockId: z.string(),
                  })
                  .optional(),
              }),
            )
            .optional(),
        })
        .parse(body);
      setGeneration((n) => n + 1);
      setResult({
        source: parsed.source,
        diagnostics: (parsed.diagnostics ?? []).map(({ address, ...d }) => ({
          ...d,
          ...(address ? { address } : {}),
        })),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : t.invalid);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog ref={dialog} className="player-preview-dialog" onCancel={onClose}>
      <header className="preview-dialog-heading">
        <strong>{t.simulation}</strong>
        <button autoFocus onClick={onClose}>
          {t.close}
        </button>
      </header>
      <p className="preview-note">{t.snapshotNote}</p>
      <form
        className="preview-config"
        onSubmit={(e) => {
          e.preventDefault();
          void launch();
        }}
      >
        <label>
          {t.startFrom}
          <select value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="story">{t.story}</option>
            <option value="chapter">{t.chapter}</option>
            <option value="scene">{t.scene}</option>
            <option value="block" disabled={!editor.selected}>
              {t.block}
            </option>
          </select>
        </label>
        <button disabled={busy}>{t.snapshot}</button>
      </form>
      <p className="preview-note">{t.testDefaults}</p>
      {error && (
        <p className="preview-note" role="alert">
          {error}
        </p>
      )}
      {busy && (
        <p className="preview-note" role="status">
          {t.loading}
        </p>
      )}
      {result && (
        <PlayerLauncher
          key={generation}
          source={result.source}
          diagnostics={result.diagnostics}
          ownerId={ownerId}
          locale={editor.locale}
          mode="simulation"
        />
      )}
    </dialog>
  );
}
