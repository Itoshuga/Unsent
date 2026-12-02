import { StudioPreferencesMenu } from "./preferences-menu";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Layers,
  Boxes,
  Undo2,
  Redo2,
  List,
  Network,
  AlignHorizontalJustifyStart,
  Scan,
  PanelRight,
} from "lucide-react";
import { BrandMark } from "@/ui/brand-mark";
import { arrangeGraph } from "../model/projection";
import { SaveIndicator } from "./session-status";
import type { StudioEditor } from "./use-studio-editor";
export function StudioToolbar({ editor }: { editor: StudioEditor }) {
  const {
    t,
    modal,
    recovery,
    ready,
    locale,
    source,
    canNavigate,
    view,
    leftPanel,
    openLeft,
    undo,
    redo,
    mode,
    setPreferredView,
    document,
    command,
    setFitSignal,
    showRight,
    discardForm,
    small,
    setMobilePanel,
    setRight,
  } = editor;
  return (
    <>
      <header className="studio-topbar" inert={modal || !!recovery || !ready}>
        <Link
          className="studio-brand"
          href={`/${locale}/stories`}
          onNavigate={(e) => {
            if (!canNavigate()) e.preventDefault();
          }}
          aria-label={t.back}
        >
          <BrandMark />
          <span>
            unsent<small>STUDIO</small>
          </span>
        </Link>
        <div className="studio-project-title">
          <span>{source.context.metadata.title}</span>
          <ChevronRight size={14} />
          <h1>{source.scene.title}</h1>
        </div>
        <SaveIndicator view={view} locale={locale} />
        <Link
          className="studio-project-back"
          href={`/${locale}/stories/${source.context.storyId}?view=chapters`}
          onNavigate={(e) => {
            if (!canNavigate()) e.preventDefault();
          }}
        >
          <ArrowLeft size={15} />
          {t.back}
        </Link>
        <a
          className="studio-language"
          href={`/${locale === "fr" ? "en" : "fr"}/stories/${source.context.storyId}/studio/${source.scene.id}`}
          onClick={(e) => {
            if (!canNavigate()) e.preventDefault();
          }}
          lang={locale === "fr" ? "en" : "fr"}
        >
          {locale === "fr" ? "EN" : "FR"}
        </a>
      </header>
      <div
        className="studio-toolbar"
        inert={modal || !!recovery || !ready}
        role="group"
        aria-label={t.tools}
      >
        <div className="studio-toolbar-group">
          <button
            className="studio-icon"
            title={t.scenes}
            aria-label={t.scenes}
            aria-pressed={leftPanel === "scenes"}
            onClick={() => openLeft("scenes")}
          >
            <Layers size={18} />
          </button>
          <button
            className="studio-icon"
            title={t.blocks}
            aria-label={t.blocks}
            aria-pressed={leftPanel === "library"}
            onClick={() => openLeft("library")}
          >
            <Boxes size={18} />
          </button>
          <span className="studio-divider" />
          <button
            className="studio-icon"
            title={t.undo}
            aria-label={t.undo}
            disabled={!view.canUndo}
            onClick={undo}
          >
            <Undo2 size={17} />
          </button>
          <button
            className="studio-icon"
            title={t.redo}
            aria-label={t.redo}
            disabled={!view.canRedo}
            onClick={redo}
          >
            <Redo2 size={17} />
          </button>
        </div>
        <div className="studio-view-switch">
          <button
            aria-pressed={mode === "sequence"}
            onClick={() => setPreferredView("sequence")}
          >
            <List size={16} />
            <span>{t.sequence}</span>
          </button>
          <button
            aria-pressed={mode === "canvas"}
            onClick={() => setPreferredView("canvas")}
          >
            <Network size={16} />
            <span>{t.canvas}</span>
          </button>
        </div>
        <div className="studio-toolbar-group studio-toolbar-end">
          <button
            className="studio-icon"
            title={t.arrange}
            aria-label={t.arrange}
            disabled={!document.graph.blocks.length}
            onClick={() =>
              command({ type: "layout", nodes: arrangeGraph(document.graph) })
            }
          >
            <AlignHorizontalJustifyStart size={17} />
          </button>
          <button
            className="studio-icon"
            title={t.fit}
            aria-label={t.fit}
            disabled={mode !== "canvas"}
            onClick={() => setFitSignal((n) => n + 1)}
          >
            <Scan size={17} />
          </button>
          <StudioPreferencesMenu editor={editor} />
          <button
            className="studio-icon"
            title={showRight ? t.hideProperties : t.showProperties}
            aria-label={showRight ? t.hideProperties : t.showProperties}
            aria-pressed={editor.editorOpen}
            disabled={!editor.selected}
            onClick={() => {
              if (!discardForm()) return;
              if (small && editor.editorPlacement === "sidebar")
                setMobilePanel(showRight ? null : "inspector");
              else setRight(!editor.editorOpen);
            }}
          >
            <PanelRight size={18} />
          </button>
        </div>
      </div>
    </>
  );
}
