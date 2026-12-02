import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
import {
  DeleteEntity,
  EditorForm,
  titleField,
  type EditorContext,
} from "./editor-context";
import { ProjectDialog } from "./project-dialog";
import { PanelHeading, ProjectEmpty } from "./project-components";
function MoveForm({
  context,
  kind,
  id,
  index,
  count,
}: {
  context: EditorContext;
  kind: "chapter.move" | "scene.move";
  id: string;
  index: number;
  count: number;
}) {
  const t = storyCopy(context.locale);
  return count > 1 ? (
    <details className="project-more-action">
      <summary>{t.move}</summary>
      <EditorForm
        context={context}
        kind={kind}
        id={id}
        fields={[
          {
            name: "direction",
            label: t.move,
            type: "select",
            value: index > 0 ? "up" : "down",
            options: [
              ...(index > 0 ? [{ value: "up", label: t.moveUp }] : []),
              ...(index < count - 1
                ? [{ value: "down", label: t.moveDown }]
                : []),
            ],
          },
        ]}
        label={t.move}
      />
    </details>
  ) : null;
}
export function ChaptersPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    w = workspaceCopy(locale);
  const chapterOptions = draft.chapters.map((c) => ({
    value: c.id,
    label: c.title,
  }));
  return (
    <>
      <PanelHeading
        title={t.chapters}
        description={w.chaptersIntro}
        action={
          <ProjectDialog
            locale={locale}
            label={t.newChapter}
            title={t.newChapter}
            primary
          >
            <EditorForm
              context={context}
              kind="chapter.create"
              fields={[titleField(t.titleField)]}
              label={t.add}
            />
          </ProjectDialog>
        }
      />
      {!draft.chapters.length && <ProjectEmpty title={t.noChapters} />}
      <div className="project-chapters">
        {draft.chapters.map((chapter, index) => (
          <section className="author-section project-chapter" key={chapter.id}>
            <header>
              <span className="project-chapter-number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3>{chapter.title}</h3>
                <p>
                  {chapter.scenes.length}{" "}
                  {chapter.scenes.length === 1 ? w.scene : w.scenes}
                </p>
              </div>
              <ProjectDialog
                locale={locale}
                label={w.manage}
                title={`${w.manage} · ${chapter.title}`}
              >
                <EditorForm
                  context={context}
                  kind="chapter.rename"
                  id={chapter.id}
                  fields={[titleField(t.titleField, chapter.title)]}
                />
                <details className="project-more-action">
                  <summary>{t.duplicate}</summary>
                  <EditorForm
                    context={context}
                    kind="chapter.duplicate"
                    id={chapter.id}
                    fields={[
                      titleField(
                        t.duplicateTitle,
                        `${chapter.title} (${t.duplicate})`,
                      ),
                    ]}
                    label={t.duplicate}
                  />
                </details>
                <MoveForm
                  context={context}
                  kind="chapter.move"
                  id={chapter.id}
                  index={index}
                  count={draft.chapters.length}
                />
                <div className="project-dialog-danger">
                  <DeleteEntity
                    context={context}
                    kind="chapter.delete"
                    id={chapter.id}
                  />
                </div>
              </ProjectDialog>
            </header>
            {!chapter.scenes.length && (
              <p className="project-chapter-empty">{t.noScenes}</p>
            )}
            <ol className="project-scene-list">
              {chapter.scenes.map((scene, sceneIndex) => (
                <li key={scene.id}>
                  <Layers3 size={17} aria-hidden="true" />
                  <h4>{scene.title}</h4>
                  <Link
                    className="project-scene-open"
                    href={`/${locale}/stories/${draft.storyId}/studio/${scene.id}`}
                  >
                    {w.openScene}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                  <ProjectDialog
                    locale={locale}
                    label={t.edit}
                    title={`${t.edit} · ${scene.title}`}
                  >
                    <EditorForm
                      context={context}
                      kind="scene.update"
                      id={scene.id}
                      fields={[
                        titleField(t.titleField, scene.title),
                        {
                          name: "chapterId",
                          label: t.chapters,
                          type: "select",
                          value: chapter.id,
                          options: chapterOptions,
                        },
                      ]}
                    />
                    <details className="project-more-action">
                      <summary>{t.duplicate}</summary>
                      <EditorForm
                        context={context}
                        kind="scene.duplicate"
                        id={scene.id}
                        fields={[
                          titleField(
                            t.duplicateTitle,
                            `${scene.title} (${t.duplicate})`,
                          ),
                        ]}
                        label={t.duplicate}
                      />
                    </details>
                    <MoveForm
                      context={context}
                      kind="scene.move"
                      id={scene.id}
                      index={sceneIndex}
                      count={chapter.scenes.length}
                    />
                    <div className="project-dialog-danger">
                      <DeleteEntity
                        context={context}
                        kind="scene.delete"
                        id={scene.id}
                      />
                    </div>
                  </ProjectDialog>
                </li>
              ))}
            </ol>
            <footer>
              <ProjectDialog
                locale={locale}
                label={t.newScene}
                title={`${t.newScene} · ${chapter.title}`}
                primary
              >
                <EditorForm
                  context={context}
                  kind="scene.create"
                  id={chapter.id}
                  fields={[titleField(t.titleField)]}
                  label={t.add}
                />
              </ProjectDialog>
            </footer>
          </section>
        ))}
      </div>
    </>
  );
}
