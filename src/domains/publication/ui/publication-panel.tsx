"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/locales";
import type { Draft } from "@/domains/stories/model/schema";
import type { Diagnostic, BlockAddress } from "@/core";
import type { Release } from "../model/release";
import { conversationDiagnostics } from "@/domains/player/ui/copy";
import { publicationCopy } from "./copy";
export function PublicationPanel({
  draft,
  releases,
  locale,
}: {
  draft: Draft;
  releases: Release[];
  locale: Locale;
}) {
  const t = publicationCopy(locale),
    router = useRouter(),
    [chapters, setChapters] = useState(draft.chapters.map((c) => c.id)),
    [visibility, setVisibility] = useState("private"),
    [continuations, setContinuations] = useState<Record<string, BlockAddress>>(
      {},
    ),
    [commandId, setCommandId] = useState(() => crypto.randomUUID()),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [diagnostics, setDiagnostics] = useState<readonly Diagnostic[]>([]);
  const waitIds = [
    ...new Set(
      releases.flatMap((r) =>
        r.source.story.chapters.flatMap((c) =>
          c.scenes.flatMap((s) =>
            s.graph.blocks
              .filter((b) => b.type === "chapter.wait")
              .map(
                (b) => (b.config as { continuationId: string }).continuationId,
              ),
          ),
        ),
      ),
    ),
  ];
  const targets = draft.chapters
    .filter((c) => chapters.includes(c.id))
    .flatMap((c) =>
      c.scenes
        .filter((s) => s.graph.entryBlockId)
        .map((s) => ({
          label: `${c.title} / ${s.title}`,
          value: JSON.stringify({
            chapterId: c.id,
            sceneId: s.id,
            blockId: s.graph.entryBlockId,
          }),
        })),
    );
  async function submit(validateOnly: boolean) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(
        `/${locale}/stories/${draft.storyId}/publication/api`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            commandId,
            revision: draft.revision,
            chapters,
            continuations,
            visibility,
            validateOnly,
          }),
        },
      );
      const body = await response.json();
      if (!response.ok) {
        setNotice(body.error === "conflict" ? t.conflict : t.error);
        return;
      }
      setDiagnostics(body.diagnostics ?? []);
      setNotice(
        body.releaseId ? t.published : body.valid ? t.valid : t.invalid,
      );
      if (body.releaseId) {
        setCommandId(crypto.randomUUID());
        router.refresh();
      }
    } catch {
      setNotice(t.error);
    } finally {
      setBusy(false);
    }
  }
  const diagnosticText: Record<string, string> = {
    ...conversationDiagnostics(locale),
    "phone.messages_required": t.messagesRequired,
    "phone.apps_unsupported": t.appsUnsupported,
    "publication.age_required": t.age,
    "publication.synopsis_required": t.synopsis,
    "studio.block_incomplete": t.unfinished,
    "publication.scene_entry_required": t.entry,
    "publication.chapters_required": t.required,
    "publication.empty_chapter": t.emptyChapter,
  };
  return (
    <>
      <form
        className="publication-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(false);
        }}
      >
        <p>{t.intro}</p>
        <p className="muted">
          {t.revision} {draft.revision}
        </p>
        <fieldset disabled={busy}>
          <legend>{t.chapters}</legend>
          {draft.chapters.map((c) => (
            <label className="publication-check" key={c.id}>
              <input
                type="checkbox"
                checked={chapters.includes(c.id)}
                onChange={(e) => {
                  setChapters(
                    e.target.checked
                      ? draft.chapters
                          .filter(
                            (n) => n.id === c.id || chapters.includes(n.id),
                          )
                          .map((n) => n.id)
                      : chapters.filter((id) => id !== c.id),
                  );
                  setCommandId(crypto.randomUUID());
                }}
              />
              {c.title}
            </label>
          ))}
        </fieldset>
        <label>
          {t.visibility}
          <select
            disabled={busy}
            value={visibility}
            onChange={(e) => {
              setVisibility(e.target.value);
              setCommandId(crypto.randomUUID());
            }}
          >
            <option value="private">{t.private}</option>
            <option value="unlisted">{t.unlisted}</option>
          </select>
        </label>
        {waitIds.length > 0 && (
          <fieldset disabled={busy}>
            <legend>{t.continuations}</legend>
            <p>{t.continuationNote}</p>
            {waitIds.map((id) => (
              <label key={id}>
                {id}
                <select
                  value={
                    continuations[id] ? JSON.stringify(continuations[id]) : ""
                  }
                  onChange={(e) => {
                    setContinuations((old) => {
                      const next = { ...old };
                      if (e.target.value) next[id] = JSON.parse(e.target.value);
                      else delete next[id];
                      return next;
                    });
                    setCommandId(crypto.randomUUID());
                  }}
                >
                  <option value="">{t.noTarget}</option>
                  {targets.map((target) => (
                    <option key={target.value} value={target.value}>
                      {target.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
        )}
        <div className="publication-actions">
          <button
            className="button button-quiet"
            type="button"
            disabled={busy}
            onClick={() => void submit(true)}
          >
            {t.validate}
          </button>
          <button
            className="button button-primary"
            type="submit"
            disabled={busy}
          >
            {t.publish}
          </button>
        </div>
        {busy && <p role="status">{t.busy}</p>}
        {notice && <p role="status">{notice}</p>}
        <ul className="publication-diagnostics">
          {diagnostics.map((d, i) => (
            <li key={i}>
              <strong>{d.severity === "error" ? t.blocking : t.warning}</strong>{" "}
              · {diagnosticText[d.code] ?? d.code}
              {d.address && (
                <Link
                  href={`/${locale}/stories/${draft.storyId}/studio/${d.address.sceneId}`}
                >
                  {" "}
                  · {d.address.sceneId} / {d.address.blockId}
                </Link>
              )}
              {!d.address && d.path.length > 0 && (
                <span> · {d.path.join(" / ")}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="muted">{t.note}</p>
      </form>
      <section className="publication-history">
        <h2>{t.history}</h2>
        {!releases.length && <p>{t.empty}</p>}
        {releases.map((r) => (
          <ReleaseRow key={r.id} release={r} locale={locale} />
        ))}
      </section>
    </>
  );
}
function ReleaseRow({
  release: r,
  locale,
}: {
  release: Release;
  locale: Locale;
}) {
  const t = publicationCopy(locale),
    [visibility, setVisibility] = useState(r.visibility),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <article className="publication-release">
      <div>
        <h3>
          v{r.number} · {r.source.story.metadata.title}
        </h3>
        <p>
          {new Date(r.created_at).toLocaleString(
            locale === "fr" ? "fr-FR" : "en-GB",
            { timeZone: "Europe/Paris" },
          )}{" "}
          · {r.source.story.chapters.length}{" "}
          {locale === "fr"
            ? r.source.story.chapters.length === 1
              ? "chapitre"
              : "chapitres"
            : r.source.story.chapters.length === 1
              ? "chapter"
              : "chapters"}
        </p>
        <Link href={`/${locale}/releases/${r.id}`}>{t.play}</Link>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          void fetch(`/${locale}/stories/${r.story_id}/publication/api`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: r.id, visibility }),
          })
            .then((response) =>
              setNotice(response.ok ? t.accessSaved : t.error),
            )
            .catch(() => setNotice(t.error))
            .finally(() => setBusy(false));
        }}
      >
        <label>
          {t.visibility}
          <select
            disabled={busy || r.visibility === "blocked"}
            value={visibility}
            onChange={(e) =>
              setVisibility(e.target.value as Release["visibility"])
            }
          >
            <option value="private">{t.private}</option>
            <option value="unlisted">{t.unlisted}</option>
            <option value="withdrawn">{t.withdrawn}</option>
            {r.visibility === "blocked" && (
              <option value="blocked">{t.blocked}</option>
            )}
          </select>
        </label>
        <button
          className="button button-quiet"
          disabled={busy || r.visibility === "blocked"}
        >
          {t.saveAccess}
        </button>
        {notice && <p role="status">{notice}</p>}
      </form>
    </article>
  );
}
