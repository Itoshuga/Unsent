import Link from "next/link";
import { ChevronRight, FileText, Folder, Plus } from "lucide-react";
import { storyCopy } from "@/domains/stories/ui/copy";
import { RowActions } from "./resources-dialog";
import { useOutlineDrag } from "./use-outline-drag";
import type { StudioEditor } from "./use-studio-editor";
import { say } from "./copy";

export function SceneNavigation({ editor }: { editor: StudioEditor }) {
  const { currentSource: source, locale, setProjectDialog } = editor,
    t = storyCopy(locale),
    chapters = source.context.chapters;
  const { panel, error, over, grip } = useOutlineDrag(editor);
  return (
    <nav
      className="studio-project-directory studio-outline"
      ref={panel}
      aria-label={t.chapters}
    >
      <header>
        <h2>{t.chapters}</h2>
      </header>
      <button
        type="button"
        className="studio-secondary directory-create"
        onClick={() => setProjectDialog({ kind: "chapter" })}
      >
        <Plus size={16} />
        {t.newChapter}
      </button>
      {error && (
        <p role="alert" className="studio-notice">
          {error}
        </p>
      )}
      {chapters.map((chapter, index) => {
        const open = !editor.collapsedChapters.has(chapter.id);
        return (
          <section className="outline-group" key={chapter.id}>
            <div
              className="outline-row outline-chapter"
              data-outline-item={chapter.id}
              data-chapter={chapter.id}
              data-kind="chapter"
              data-drop={over?.key === chapter.id ? over.edge : undefined}
            >
              {grip({ kind: "chapter", id: chapter.id }, chapter.title)}
              <button
                type="button"
                className="outline-disclosure"
                aria-expanded={open}
                onClick={() => editor.setChapterOpen(chapter.id, !open)}
              >
                <ChevronRight size={14} />
                <span>
                  <small>
                    {say(locale, "Chapitre", "Chapter")} {index + 1} ·{" "}
                    {chapter.scenes.length}{" "}
                    {say(
                      locale,
                      chapter.scenes.length > 1 ? "scènes" : "scène",
                      chapter.scenes.length === 1 ? "scene" : "scenes",
                    )}
                  </small>
                  <strong>{chapter.title}</strong>
                </span>
              </button>
              <RowActions
                editor={editor}
                entity="chapter"
                id={chapter.id}
                title={chapter.title}
                onEdit={() =>
                  setProjectDialog({ kind: "chapter", id: chapter.id })
                }
              />
            </div>
            {open && (
              <div className="outline-children">
                {chapter.scenes.map((scene, i) => (
                  <div
                    key={scene.id}
                    className="outline-row outline-scene"
                    data-current={scene.id === source.scene.id}
                    data-kind="scene"
                    data-chapter={chapter.id}
                    data-outline-item={scene.id}
                    data-drop={over?.key === scene.id ? over.edge : undefined}
                  >
                    {grip({ kind: "scene", id: scene.id }, scene.title)}
                    <Link
                      prefetch={false}
                      aria-current={
                        scene.id === source.scene.id ? "page" : undefined
                      }
                      href={`/${locale}/stories/${source.context.storyId}/studio/${scene.id}?panel=scenes`}
                      onNavigate={(e) => {
                        e.preventDefault();
                        if (scene.id !== source.scene.id)
                          void editor.navigateToScene(scene.id);
                        else if (editor.small) editor.setMobilePanel(null);
                      }}
                    >
                      <FileText size={14} />
                      <span>
                        <strong>{scene.title}</strong>
                        <small>
                          {index + 1}.{i + 1} · {scene.blockIds.length}{" "}
                          {say(
                            locale,
                            scene.blockIds.length > 1 ? "blocs" : "bloc",
                            scene.blockIds.length === 1 ? "block" : "blocks",
                          )}
                        </small>
                      </span>
                    </Link>
                    <RowActions
                      editor={editor}
                      entity="scene"
                      id={scene.id}
                      title={scene.title}
                      onEdit={() =>
                        setProjectDialog({
                          kind: "scene",
                          chapterId: chapter.id,
                          id: scene.id,
                        })
                      }
                    />
                  </div>
                ))}
                {!chapter.scenes.length && (
                  <p className="outline-empty">
                    <Folder size={14} />
                    {t.noScenes}
                  </p>
                )}
                <button
                  type="button"
                  className="studio-text-button"
                  aria-label={t.newScene + " · " + chapter.title}
                  onClick={() =>
                    setProjectDialog({ kind: "scene", chapterId: chapter.id })
                  }
                >
                  <Plus size={14} />
                  {t.newScene}
                </button>
              </div>
            )}
          </section>
        );
      })}
    </nav>
  );
}
