import { Plus, Pencil, Trash2 } from "lucide-react";
import { storyCopy } from "@/domains/stories/ui/copy";
import {
  CharacterDirectory,
  ConversationDirectory,
} from "./resource-directory";
import { CharacterDialog } from "./character-dialog";
import { ConversationDialog } from "./resource-conversations";
import { OutlineDialog } from "./outline-dialog";
import type { ProjectDialogTarget, ProjectEntity } from "./project-panel-types";
import { ProjectFormDialog } from "./project-form-dialog";
import type { StudioEditor } from "./use-studio-editor";
import { say } from "./copy";
import "./resource-directory.css";

export function RowActions({
  editor,
  id,
  title,
  entity,
  onEdit,
}: {
  editor: StudioEditor;
  id: string;
  title: string;
  entity: ProjectEntity;
  onEdit: () => void;
}) {
  const t = storyCopy(editor.locale),
    protectedPlayer =
      entity === "character" &&
      id === editor.currentSource.context.settings.playerCharacterId;
  return (
    <span className="studio-row-actions">
      <button
        type="button"
        className="studio-icon"
        aria-label={t.edit + " · " + title}
        title={t.edit}
        onClick={onEdit}
      >
        <Pencil size={14} />
      </button>
      {!protectedPlayer && (
        <button
          type="button"
          className="studio-icon"
          aria-label={t.delete + " · " + title}
          title={t.delete}
          onClick={() =>
            editor.setProjectDialog({ kind: "delete", entity, id, title })
          }
        >
          <Trash2 size={14} />
        </button>
      )}
    </span>
  );
}
export function ResourceSidebar({
  editor,
  tab,
}: {
  editor: StudioEditor;
  tab: "characters" | "conversations";
}) {
  const { locale, currentSource, setProjectDialog } = editor,
    t = storyCopy(locale),
    source = currentSource.context;
  const kind = tab === "characters" ? "character" : "conversation";
  const Directory =
    kind === "character" ? CharacterDirectory : ConversationDirectory;
  return (
    <section className="studio-project-directory">
      <header>
        <h2>{t[tab]}</h2>
        <span>{source[tab].length}</span>
      </header>
      <button
        type="button"
        className="studio-secondary directory-create"
        onClick={() => setProjectDialog({ kind })}
      >
        <Plus size={16} />
        {kind === "character" ? t.newCharacter : t.newConversation}
      </button>
      <Directory
        source={source}
        locale={locale}
        actions={(id, title) => (
          <RowActions
            editor={editor}
            entity={kind}
            id={id}
            title={title}
            onEdit={() => setProjectDialog({ kind, id })}
          />
        )}
      />
    </section>
  );
}
export function ProjectDialogs({
  editor,
  target,
}: {
  editor: StudioEditor;
  target: ProjectDialogTarget;
}) {
  const close = () => editor.setProjectDialog(null);
  switch (target.kind) {
    case "character":
      return <CharacterDialog editor={editor} id={target.id} onClose={close} />;
    case "conversation":
      return (
        <ConversationDialog editor={editor} id={target.id} onClose={close} />
      );
    case "scene":
      return <OutlineDialog editor={editor} {...target} onClose={close} />;
    case "chapter":
      return (
        <OutlineDialog
          editor={editor}
          kind="chapter"
          id={target.id}
          onClose={close}
        />
      );
    case "delete": {
      const { locale, currentSource } = editor,
        t = storyCopy(locale);
      const chapter =
        target.entity === "chapter"
          ? currentSource.context.chapters.find((c) => c.id === target.id)
          : null;
      const active =
        (target.entity === "scene" && target.id === currentSource.scene.id) ||
        chapter?.id === currentSource.chapterId;
      return (
        <ProjectFormDialog
          locale={locale}
          title={t.delete + " · " + target.title}
          onClose={close}
          submitLabel={t.delete}
          danger
          onSave={async () => {
            if (active && !editor.canNavigate()) return false;
            await editor.resourceCommand({
              type: `${target.entity}.delete`,
              id: target.id,
            });
          }}
        >
          <p>
            {chapter
              ? say(
                  locale,
                  `Ce chapitre et ses scènes (${chapter.scenes.length}) seront supprimés de l’histoire.`,
                  `This chapter and its scenes (${chapter.scenes.length}) will be deleted from the story.`,
                )
              : say(
                  locale,
                  `Supprimer « ${target.title} » de cette histoire ?`,
                  `Delete “${target.title}” from this story?`,
                )}
          </p>
        </ProjectFormDialog>
      );
    }
  }
}
