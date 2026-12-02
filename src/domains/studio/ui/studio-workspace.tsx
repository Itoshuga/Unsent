import { StudioResourcesDialog } from "./resources-dialog";
import { StudioDialog } from "./studio-dialog";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import dynamic from "next/dynamic";
import {
  X,
  Copy,
  Clipboard,
  CopyPlus,
  Trash2,
  Search,
  Plus,
} from "lucide-react";
import { BlockLibrary } from "./library";
import { SceneNavigation } from "./scene-navigation";
import { Inspector } from "./inspector";
import { SequenceEditor } from "./sequence";
import { QuickWriter } from "./writer";
import { blockLabel } from "./labels";
import type { StudioEditor } from "./use-studio-editor";
const Canvas = dynamic(() => import("./canvas").then((m) => m.StudioCanvas), {
  ssr: false,
});
export function StudioWorkspace({ editor }: { editor: StudioEditor }) {
  const {
    t,
    modal,
    leftPanel,
    small,
    narrow,
    setMobilePanel,
    locale,
    create,
    currentSource,
    canNavigate,
    recovery,
    ready,
    selection,
    copy,
    paste,
    duplicate,
    remove,
    query,
    setQuery,
    searchResults,
    revealBlock,
    setInsertion,
    setLeft,
    mode,
    document,
    select,
    command,
    fitSignal,
    reveal,
    trail,
    discardForm,
    setTrail,
    insert,
    formEpoch,
    write,
    setWriterDraft,
    showRight,
    inspectorKey,
    selected,
    closePanel,
  } = editor;
  return (
    <div
      className="studio-workspace"
      data-modal={modal}
      inert={!!recovery || !ready}
    >
      {modal && <div className="studio-scrim" />}
      {leftPanel && (
        <aside
          className="studio-left studio-panel"
          role={small ? "dialog" : undefined}
          aria-modal={small ? true : undefined}
          aria-label={leftPanel === "library" ? t.blocks : t.scenes}
        >
          {small && (
            <button
              className="studio-panel-close studio-icon"
              aria-label={t.close}
              onClick={() => setMobilePanel(null)}
            >
              <X size={20} />
            </button>
          )}
          {leftPanel === "library" ? (
            <BlockLibrary
              locale={locale}
              compact={small}
              onCreate={(type) => create(type)}
            />
          ) : (
            <SceneNavigation
              source={currentSource}
              locale={locale}
              canNavigate={canNavigate}
            />
          )}
        </aside>
      )}
      <section
        className="studio-center"
        aria-label={t.scene}
        inert={modal || !!recovery || !ready}
      >
        <div className="studio-editbar">
          <div className="studio-toolbar-group">
            <button
              className="studio-icon"
              title={t.copy}
              aria-label={t.copy}
              disabled={!selection.length}
              onClick={() => void copy()}
            >
              <Copy size={16} />
            </button>
            <button
              className="studio-icon"
              title={t.paste}
              aria-label={t.paste}
              onClick={() => void paste()}
            >
              <Clipboard size={16} />
            </button>
            <button
              className="studio-icon"
              title={t.duplicate}
              aria-label={t.duplicate}
              disabled={!selection.length}
              onClick={duplicate}
            >
              <CopyPlus size={16} />
            </button>
            <button
              className="studio-icon"
              title={t.remove}
              aria-label={t.remove}
              disabled={!selection.length}
              onClick={remove}
            >
              <Trash2 size={16} />
            </button>
          </div>
          <div className="studio-search">
            <Search size={15} />
            <input
              aria-label={t.search}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
            />
            {query && (
              <div className="studio-search-results">
                {!searchResults.length && <p>{t.none}</p>}
                {searchResults.map((b) => (
                  <button key={b.id} onClick={() => revealBlock(b.id)}>
                    {blockLabel(b, currentSource, locale)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            className="studio-add-button"
            aria-label={t.add}
            title={t.add}
            onClick={() => {
              setInsertion(null);
              setLeft("library");
              if (small) setMobilePanel("library");
            }}
          >
            <Plus size={16} />
            <span>{t.add}</span>
          </button>
        </div>
        <div className="studio-surface">
          {mode === "canvas" ? (
            <>
              <Canvas
                document={document}
                source={currentSource}
                locale={locale}
                selection={selection}
                onSelect={(ids, show) => select(ids, show)}
                editing={editor.blockEditing}
                api={editor.canvasApi}
                onCommand={command}
                onCreate={create}
                fitSignal={fitSignal}
                reveal={reveal}
              />
              {!document.graph.blocks.length && (
                <div className="canvas-empty-caption">
                  <p className="studio-overline">{t.scene} 01</p>
                  <h2>{t.empty}</h2>
                  <p>{t.emptyHint}</p>
                </div>
              )}
            </>
          ) : (
            <SequenceEditor
              document={document}
              source={currentSource}
              locale={locale}
              selection={selection}
              trail={trail}
              editing={editor.blockEditing}
              onDrop={(type, target) => create(type, undefined, target)}
              onPath={(path) => {
                if (discardForm()) setTrail(path);
              }}
              onSelect={(ids) => select(ids)}
              onCommand={command}
              onInsert={insert}
              onAdd={() => {
                setLeft("library");
                if (small) setMobilePanel("library");
              }}
            />
          )}
        </div>
        <QuickWriter
          key={`${formEpoch}:${currentSource.context.conversations.map((c) => c.id).join(",")}`}
          source={currentSource}
          document={document}
          locale={locale}
          selected={selection.at(-1)}
          compact={narrow}
          onWrite={write}
          onDirty={setWriterDraft}
        />
      </section>
      {editor.resourcesOpen && <StudioResourcesDialog editor={editor} />}
      {editor.dialogEditing && !editor.resourcesOpen && (
        <StudioDialog
          locale={locale}
          title={studioPreferencesCopy(locale).editor}
          onClose={closePanel}
          busy={editor.importingImage}
        >
          <Inspector
            key={inspectorKey}
            block={selected}
            editing={editor.blockEditing}
            source={currentSource}
            document={document}
            locale={locale}
            onCancel={closePanel}
            onCommand={command}
            onInsert={insert}
            header={false}
          />
        </StudioDialog>
      )}
      {showRight && (
        <aside
          className="studio-right studio-panel"
          role={small ? "dialog" : undefined}
          aria-modal={small ? true : undefined}
          aria-label={t.properties}
        >
          <Inspector
            key={inspectorKey}
            block={selected}
            editing={editor.blockEditing}
            source={currentSource}
            document={document}
            locale={locale}
            onCancel={closePanel}
            onCommand={command}
            onInsert={insert}
          />
        </aside>
      )}
    </div>
  );
}
