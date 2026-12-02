import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Layers,
  Boxes,
  ContactRound,
  List,
  MessagesSquare,
  Network,
  PanelRight,
  Play,
} from "lucide-react";
import { BrandMark } from "@/ui/brand-mark";
import { playerCopy } from "@/domains/player/ui/copy";
import { storyCopy } from "@/domains/stories/ui/copy";
import { SaveIndicator } from "./session-status";
import { StudioPreferencesMenu } from "./preferences-menu";
import type { StudioEditor } from "./use-studio-editor";

export function StudioToolbar({
  editor,
  onPreview,
}: {
  editor: StudioEditor;
  onPreview: () => void;
}) {
  const { t, locale, source, mode, canNavigate, leftPanel, showRight } = editor;
  const story = storyCopy(locale);
  const blocked = !!editor.recovery || !editor.ready;
  return (
    <>
      <header className="studio-topbar" inert={blocked}>
        <Link
          className="studio-brand"
          href={`/${locale}/stories`}
          aria-label={locale === "fr" ? "Mes histoires" : "My stories"}
          onNavigate={(e) => {
            if (!canNavigate()) e.preventDefault();
          }}
        >
          <BrandMark />
          <span>
            unsent<small>Studio</small>
          </span>
        </Link>
        <div className="studio-project-title">
          <Link
            className="studio-project-back"
            href={`/${locale}/stories/${source.context.storyId}?view=chapters`}
            title={t.back}
            aria-label={t.back}
            onNavigate={(e) => {
              if (!canNavigate()) e.preventDefault();
            }}
          >
            <ArrowLeft size={16} />
            <span>{source.context.metadata.title}</span>
          </Link>
          <ChevronRight size={14} />
          <h1>{source.scene.title}</h1>
        </div>
        <SaveIndicator view={editor.view} locale={locale} />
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
        <StudioPreferencesMenu editor={editor} />
        <button
          className="studio-run"
          onClick={onPreview}
          aria-label={playerCopy(locale).simulation}
          title={playerCopy(locale).simulation}
        >
          <Play size={15} />
          <span>{locale === "fr" ? "Tester" : "Test"}</span>
        </button>
      </header>
      <div
        className="studio-toolbar"
        role="group"
        aria-label={t.tools}
        inert={blocked}
      >
        <div className="studio-toolbar-group studio-panel-switch">
          <button
            className="studio-icon"
            title={t.scenes}
            aria-label={t.scenes}
            aria-pressed={leftPanel === "scenes"}
            onClick={() => editor.openLeft("scenes")}
          >
            <Layers size={17} />
            <span>{t.scenes}</span>
          </button>
          <button
            className="studio-icon"
            title={t.blocks}
            aria-label={t.blocks}
            aria-pressed={leftPanel === "library"}
            onClick={() => editor.openLeft("library")}
          >
            <Boxes size={17} />
            <span>{t.blocks}</span>
          </button>
          <button
            type="button"
            className="studio-icon"
            title={story.characters}
            aria-label={story.characters}
            aria-haspopup="dialog"
            disabled={editor.importingImage}
            onClick={() => editor.openResourceTab("characters")}
          >
            <ContactRound size={17} />
            <span>{story.characters}</span>
          </button>
          <button
            type="button"
            className="studio-icon"
            title={story.conversations}
            aria-label={story.conversations}
            aria-haspopup="dialog"
            disabled={editor.importingImage}
            onClick={() => editor.openResourceTab("conversations")}
          >
            <MessagesSquare size={17} />
            <span>{story.conversations}</span>
          </button>
        </div>
        <div className="studio-view-switch">
          <button
            aria-pressed={mode === "canvas"}
            onClick={() => editor.setPreferredView("canvas")}
          >
            <Network size={16} />
            <span>{t.canvas}</span>
          </button>
          <button
            aria-pressed={mode === "sequence"}
            onClick={() => editor.setPreferredView("sequence")}
          >
            <List size={16} />
            <span>{t.sequence}</span>
          </button>
        </div>
        <button
          className="studio-inspector-toggle studio-icon"
          aria-pressed={showRight}
          aria-label={showRight ? t.hideProperties : t.showProperties}
          title={showRight ? t.hideProperties : t.showProperties}
          disabled={!editor.document.graph.blocks.length}
          onClick={editor.toggleInspector}
        >
          <PanelRight size={17} />
          <span>{t.properties}</span>
        </button>
      </div>
    </>
  );
}
