import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { playerCopy } from "@/domains/player/ui/copy";
import { Play } from "lucide-react";
import { CheckCheck, Download, HelpCircle, X } from "lucide-react";
import type { StudioEditor } from "./use-studio-editor";
export function StudioFooter({
  editor,
  onPreview,
}: {
  editor: StudioEditor;
  onPreview: () => void;
}) {
  const {
    t,
    modal,
    recovery,
    ready,
    document,
    selection,
    view,
    checksOpen,
    setChecksOpen,
    problems,
    exportCurrent,
    revealBlock,
  } = editor;
  return (
    <footer className="studio-statusbar" inert={modal || !!recovery || !ready}>
      <span>
        {document.graph.blocks.length} {t.count}
        {selection.length > 0 && ` · ${selection.length} ${t.selected}`}
      </span>
      <span className="studio-revision">
        {t.revision} {view.revision}
      </span>
      <div>
        <button
          className="studio-text-button"
          aria-expanded={checksOpen}
          onClick={() => setChecksOpen(!checksOpen)}
        >
          <CheckCheck size={15} />
          {t.issues}
          <span className="studio-count">{problems.length}</span>
        </button>
        <button
          className="studio-icon"
          title={playerCopy(editor.locale).simulation}
          aria-label={playerCopy(editor.locale).simulation}
          onClick={onPreview}
        >
          <Play size={16} />
        </button>
        <button
          className="studio-icon"
          title={t.export}
          aria-label={t.export}
          onClick={exportCurrent}
        >
          <Download size={15} />
        </button>
        <details className="studio-help">
          <summary aria-label={t.help}>
            <HelpCircle size={16} />
          </summary>
          <p>{t.helpText}</p>
        </details>
      </div>
      {checksOpen && (
        <section className="studio-checks">
          <div className="studio-panel-heading">
            <h2>{t.issues}</h2>
            <button
              className="studio-icon"
              aria-label={t.close}
              onClick={() => setChecksOpen(false)}
            >
              <X size={17} />
            </button>
          </div>
          <p>{t.draftNote}</p>
          {!problems.length ? (
            <p>{t.noIssues}</p>
          ) : (
            <ul>
              {problems.slice(0, 100).map((p, i) => (
                <li key={i}>
                  <button
                    className="studio-text-button"
                    onClick={() => {
                      if (p.address) revealBlock(p.address.blockId);
                    }}
                    disabled={!p.address}
                  >
                    {p.code === "studio.block_incomplete"
                      ? studioPreferencesCopy(editor.locale).unfinished
                      : p.code === "studio.entry_required"
                        ? t.requiredEntry
                        : p.code === "studio.unreachable"
                          ? t.orphan
                          : t.requiredOutput}
                    {p.path.length ? ` · ${p.path.join(" / ")}` : ""}
                    {p.address ? ` · ${p.address.blockId.slice(0, 8)}` : ""}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </footer>
  );
}
