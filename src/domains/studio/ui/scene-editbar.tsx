import { useEffect, useRef } from "react";
import {
  AlignHorizontalJustifyStart,
  Clipboard,
  Copy,
  CopyPlus,
  Ellipsis,
  CheckCheck,
  Download,
  Plus,
  Redo2,
  Search,
  Trash2,
  Undo2,
} from "lucide-react";
import { arrangeGraph } from "../model/projection";
import { blockLabel } from "./labels";
import type { StudioEditor } from "./use-studio-editor";

export function SceneEditbar({ editor }: { editor: StudioEditor }) {
  const { t, mode, selection, query, setQuery, document: scene } = editor;
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => {
    if (menu.current) menu.current.open = false;
  };
  useEffect(() => {
    const dismiss = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) closeMenu();
    };
    window.addEventListener("pointerdown", dismiss);
    return () => window.removeEventListener("pointerdown", dismiss);
  }, []);
  const actions = [
    {
      label: t.copy,
      Icon: Copy,
      run: editor.copy,
      enabled: selection.length > 0,
    },
    { label: t.paste, Icon: Clipboard, run: editor.paste, enabled: true },
    {
      label: t.duplicate,
      Icon: CopyPlus,
      run: editor.duplicate,
      enabled: selection.length > 0,
    },
    {
      label: t.remove,
      Icon: Trash2,
      run: editor.remove,
      enabled: selection.length > 0,
    },
  ];
  return (
    <div className="studio-editbar">
      <div
        className="studio-search"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setQuery("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setQuery("");
        }}
      >
        <Search size={16} />
        <input
          aria-label={t.search}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            editor.narrow
              ? editor.locale === "fr"
                ? "Rechercher"
                : "Find blocks"
              : t.search
          }
        />
        {query && (
          <div className="studio-search-results">
            {!editor.searchResults.length && <p>{t.none}</p>}
            {editor.searchResults.map((b) => (
              <button key={b.id} onClick={() => editor.revealBlock(b.id)}>
                {blockLabel(b, editor.currentSource, editor.locale)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="studio-history-actions">
        <button
          className="studio-icon"
          title={t.undo}
          aria-label={t.undo}
          disabled={!editor.view.canUndo}
          onClick={editor.undo}
        >
          <Undo2 size={16} />
        </button>
        <button
          className="studio-icon"
          title={t.redo}
          aria-label={t.redo}
          disabled={!editor.view.canRedo}
          onClick={editor.redo}
        >
          <Redo2 size={16} />
        </button>
      </div>
      <details
        className="studio-action-menu"
        ref={menu}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            closeMenu();
            menu.current?.querySelector("summary")?.focus();
          }
        }}
      >
        <summary className="studio-icon" aria-label={t.tools} title={t.tools}>
          <Ellipsis size={18} />
        </summary>
        <div>
          {actions.map(({ label, Icon, run, enabled }) => (
            <button
              key={label}
              disabled={!enabled}
              onClick={() => {
                closeMenu();
                void run();
              }}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
          {editor.narrow && (
            <>
              <button
                onClick={() => {
                  closeMenu();
                  editor.setChecksOpen(true);
                }}
              >
                <CheckCheck size={16} />
                {t.issues}
                <span className="studio-count">{editor.problems.length}</span>
              </button>
              <button
                onClick={() => {
                  closeMenu();
                  editor.exportCurrent();
                }}
              >
                <Download size={16} />
                {t.export}
              </button>
            </>
          )}
          {mode === "canvas" && (
            <button
              disabled={!scene.graph.blocks.length}
              onClick={() => {
                closeMenu();
                if (
                  editor.command({
                    type: "layout",
                    nodes: arrangeGraph(scene.graph),
                  })
                )
                  editor.setFitSignal((n) => n + 1);
              }}
            >
              <AlignHorizontalJustifyStart size={16} />
              {t.arrange}
            </button>
          )}
        </div>
      </details>
      <button
        className="studio-add-button"
        aria-label={t.add}
        title={t.add}
        onClick={editor.openLibrary}
      >
        <Plus size={16} />
        <span>{editor.locale === "fr" ? "Ajouter" : "Add"}</span>
      </button>
    </div>
  );
}
