import { SceneEditbar } from "./scene-editbar";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { blockLabel, portLabel } from "./labels";
import { CheckCheck, Download, HelpCircle, X } from "lucide-react";
import type { StudioEditor } from "./use-studio-editor";
export function StudioFooter({ editor }: { editor: StudioEditor }) {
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
  const count = document.graph.blocks.length;
  const selectedLabel =
    editor.locale === "fr" && selection.length === 1
      ? "sélectionné"
      : t.selected;
  return (
    <footer className="studio-statusbar" inert={modal || !!recovery || !ready}>
      <span className="studio-total">
        {count}{" "}
        {count === 1 ? t.block.toLocaleLowerCase(editor.locale) : t.count}
        {selection.length > 0 && ` · ${selection.length} ${selectedLabel}`}
      </span>
      <span className="studio-revision">
        {t.revision} {view.revision}
      </span>
      {editor.narrow ? (
        <SceneEditbar editor={editor} />
      ) : (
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
      )}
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
              {problems.slice(0, 100).map((p, i) => {
                const block = document.graph.blocks.find(
                  (b) => b.id === p.address?.blockId,
                );
                return (
                  <li key={i}>
                    <button
                      className="studio-text-button"
                      onClick={() => {
                        if (p.address) {
                          setChecksOpen(false);
                          revealBlock(p.address.blockId);
                        }
                      }}
                      disabled={!p.address}
                    >
                      {p.code === "studio.block_incomplete"
                        ? studioPreferencesCopy(editor.locale).unfinished
                        : p.code === "studio.entry_required"
                          ? t.requiredEntry
                          : p.code === "studio.unreachable"
                            ? t.orphan
                            : p.code === "studio.cycle"
                              ? t.loop
                              : t.requiredOutput}
                      {block && p.code === "studio.output_required" && p.path[0]
                        ? ` · ${portLabel(block, String(p.path[0]), editor.locale)}`
                        : ""}
                      {block &&
                        ` · ${blockLabel(block, editor.currentSource, editor.locale)}`}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </footer>
  );
}
