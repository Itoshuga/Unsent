import Link from "next/link";
import { storyCopy } from "./copy";
import {
  DeleteEntity,
  EditorForm,
  titleField,
  type EditorContext,
} from "./editor-context";
export function ChaptersPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    chapterOptions = draft.chapters.map((c) => ({
      value: c.id,
      label: c.title,
    }));
  return (
    <>
      {!draft.chapters.length && <p>{t.noChapters}</p>}
      {draft.chapters.map((chapter, index) => (
        <section className="author-section" key={chapter.id}>
          <h2>{chapter.title}</h2>
          <div className="entity-tools">
            <details>
              <summary>{t.rename}</summary>
              <EditorForm
                context={context}
                kind="chapter.rename"
                id={chapter.id}
                fields={[titleField(t.titleField, chapter.title)]}
              />
            </details>
            <details>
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
            {draft.chapters.length > 1 && (
              <details>
                <summary>{t.move}</summary>
                <EditorForm
                  context={context}
                  kind="chapter.move"
                  id={chapter.id}
                  fields={[
                    {
                      name: "direction",
                      label: t.move,
                      type: "select",
                      value: index > 0 ? "up" : "down",
                      options: [
                        ...(index > 0
                          ? [{ value: "up", label: t.moveUp }]
                          : []),
                        ...(index < draft.chapters.length - 1
                          ? [{ value: "down", label: t.moveDown }]
                          : []),
                      ],
                    },
                  ]}
                  label={t.move}
                />
              </details>
            )}
            <DeleteEntity
              context={context}
              kind="chapter.delete"
              id={chapter.id}
            />
          </div>
          {!chapter.scenes.length && <p className="muted">{t.noScenes}</p>}
          <ol className="scene-list">
            {chapter.scenes.map((scene, sceneIndex) => (
              <li key={scene.id}>
                <h3>{scene.title}</h3>
                <Link
                  className="button button-primary"
                  href={`/${locale}/stories/${draft.storyId}/studio/${scene.id}`}
                >
                  {locale === "fr" ? "Ouvrir dans le Studio" : "Open in Studio"}
                </Link>
                <div className="entity-tools">
                  <details>
                    <summary>{t.edit}</summary>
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
                  </details>
                  <details>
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
                  {chapter.scenes.length > 1 && (
                    <details>
                      <summary>{t.move}</summary>
                      <EditorForm
                        context={context}
                        kind="scene.move"
                        id={scene.id}
                        fields={[
                          {
                            name: "direction",
                            label: t.move,
                            type: "select",
                            value: sceneIndex > 0 ? "up" : "down",
                            options: [
                              ...(sceneIndex > 0
                                ? [{ value: "up", label: t.moveUp }]
                                : []),
                              ...(sceneIndex < chapter.scenes.length - 1
                                ? [{ value: "down", label: t.moveDown }]
                                : []),
                            ],
                          },
                        ]}
                        label={t.move}
                      />
                    </details>
                  )}
                  <DeleteEntity
                    context={context}
                    kind="scene.delete"
                    id={scene.id}
                  />
                </div>
              </li>
            ))}
          </ol>
          <details className="add-entity">
            <summary>{t.newScene}</summary>
            <EditorForm
              context={context}
              kind="scene.create"
              id={chapter.id}
              fields={[titleField(t.titleField)]}
              label={t.add}
            />
          </details>
        </section>
      ))}
      <details className="add-entity">
        <summary>{t.newChapter}</summary>
        <EditorForm
          context={context}
          kind="chapter.create"
          fields={[titleField(t.titleField)]}
          label={t.add}
        />
      </details>
    </>
  );
}
