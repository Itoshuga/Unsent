import { ProjectDialogs, ResourceSidebar } from "./resources-dialog";
import { storyCopy } from "@/domains/stories/ui/copy";
import "./project-sidebar.css";
import { useState } from "react";
import {
  StudioContextMenu,
  type StudioMenuRequest,
} from "./studio-context-menu";
import { StudioDialog } from "./studio-dialog";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import dynamic from "next/dynamic";
import { X, Plus, Workflow } from "lucide-react";
import { WorkspacePanel } from "./workspace-panel";
import { SceneEditbar } from "./scene-editbar";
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
  const [menu, setMenu] = useState<StudioMenuRequest | null>(null);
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
    recovery,
    ready,
    selection,
    revealBlock,
    setInsertion,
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
    write,
    setWriterDraft,
    showRight,
    inspectorKey,
    selected,
    closePanel,
  } = editor;
  const insertionBlock =
    editor.insertion &&
    document.graph.blocks.find((b) => b.id === editor.insertion?.blockId);
  return (
    <div
      className="studio-workspace"
      data-modal={modal}
      inert={!!recovery || !ready}
    >
      {leftPanel && (
        <WorkspacePanel
          compact={small}
          side="left"
          title={
            leftPanel === "library"
              ? t.blocks
              : leftPanel === "scenes"
                ? t.scenes
                : storyCopy(locale)[leftPanel]
          }
          onClose={() => {
            setMobilePanel(null);
            setInsertion(null);
          }}
        >
          {small && (
            <button
              className="studio-panel-close studio-icon"
              aria-label={t.close}
              onClick={() => {
                setMobilePanel(null);
                setInsertion(null);
              }}
            >
              <X size={20} />
            </button>
          )}
          {leftPanel === "library" && insertionBlock && (
            <div className="studio-insert-target" role="status">
              {t.insertAfter} ·{" "}
              {blockLabel(insertionBlock, currentSource, locale)}
              <button
                className="studio-icon"
                title={t.cancel}
                aria-label={t.cancel}
                onClick={() => setInsertion(null)}
              >
                <X size={14} />
              </button>
            </div>
          )}
          {leftPanel === "library" ? (
            <BlockLibrary
              locale={locale}
              compact={small}
              onCreate={(type) => create(type)}
            />
          ) : leftPanel === "scenes" ? (
            <SceneNavigation editor={editor} />
          ) : (
            <ResourceSidebar key={leftPanel} editor={editor} tab={leftPanel} />
          )}
        </WorkspacePanel>
      )}
      <section
        className="studio-center"
        aria-label={t.scene}
        inert={modal || !!recovery || !ready}
      >
        {!narrow && <SceneEditbar editor={editor} />}
        <div className="studio-surface">
          {mode === "canvas" ? (
            <>
              <Canvas
                document={document}
                source={currentSource}
                locale={locale}
                selection={selection}
                onSelect={select}
                editing={editor.blockEditing}
                api={editor.canvasApi}
                onCommand={command}
                onCreate={create}
                onOpenMenu={setMenu}
                fitSignal={fitSignal}
                reveal={reveal}
              />
              {!document.graph.blocks.length && (
                <div className="canvas-empty-caption">
                  <Workflow size={30} aria-hidden="true" />
                  <h2>{t.empty}</h2>
                  <p>
                    {locale === "fr"
                      ? "Placez un bloc sur le canvas pour commencer votre scène."
                      : "Place a block on the canvas to start your scene."}
                  </p>
                  <button
                    className="studio-primary"
                    onClick={() => create("conversation.start")}
                  >
                    <Plus size={16} />
                    {locale === "fr"
                      ? "Commencer une conversation"
                      : "Start a conversation"}
                  </button>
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
              onSelect={select}
              onCommand={command}
              onOpenMenu={setMenu}
              onInsert={insert}
              beforeOrganize={discardForm}
              onAdd={editor.openLibrary}
            />
          )}
        </div>
        {menu && (
          <StudioContextMenu
            request={menu}
            locale={locale}
            canOrganize={document.graph.blocks.length > 0}
            onClose={() => setMenu(null)}
            onAction={(action) => {
              const { target } = menu;
              if (target.kind === "blocks") {
                if (action === "copy") void editor.copy(target.ids);
                if (action === "duplicate") editor.duplicate(target.ids);
                if (action === "remove") editor.remove(target.ids);
              } else if (action === "paste") {
                void editor.paste(
                  target.kind === "canvas"
                    ? { position: target.position }
                    : { sequence: true },
                );
              } else if (action === "organize") {
                if (target.kind === "canvas") editor.arrangeCanvas();
                else target.organize();
              }
            }}
          />
        )}
        <QuickWriter
          onResources={editor.openResources}
          source={currentSource}
          document={document}
          locale={locale}
          selected={selection.at(-1)}
          compact={narrow}
          onWrite={write}
          onDirty={setWriterDraft}
        />
      </section>
      {editor.dialogEditing && (
        <StudioDialog
          locale={locale}
          title={studioPreferencesCopy(locale).editor}
          onClose={closePanel}
          busy={editor.importingImage}
        >
          <Inspector
            fieldsKey={inspectorKey}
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
        <WorkspacePanel
          compact={small}
          side="right"
          title={t.properties}
          onClose={closePanel}
        >
          <Inspector
            onSelectBlock={revealBlock}
            fieldsKey={inspectorKey}
            block={selected}
            editing={editor.blockEditing}
            source={currentSource}
            document={document}
            locale={locale}
            onCancel={closePanel}
            onCommand={command}
            onInsert={insert}
          />
        </WorkspacePanel>
      )}
      {editor.projectDialog && (
        <ProjectDialogs
          key={JSON.stringify(editor.projectDialog)}
          editor={editor}
          target={editor.projectDialog}
        />
      )}
    </div>
  );
}
