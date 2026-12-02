import { useState } from "react";
import { storyCopy } from "@/domains/stories/ui/copy";
import type { StudioEditor } from "./use-studio-editor";
import { Field } from "./blocks/shared";
import { ProjectFormDialog } from "./project-form-dialog";
import { say } from "./copy";
export function OutlineDialog({
  editor,
  kind,
  id,
  chapterId,
  onClose,
}: {
  editor: StudioEditor;
  kind: "chapter" | "scene";
  id?: string | undefined;
  chapterId?: string | undefined;
  onClose: () => void;
}) {
  const { locale, currentSource, resourceCommand } = editor,
    t = storyCopy(locale),
    chapters = currentSource.context.chapters;
  const [parent, setParent] = useState(chapterId ?? currentSource.chapterId);
  const siblings =
    kind === "chapter"
      ? chapters
      : (chapters.find((c) => c.id === parent)?.scenes ?? []);
  const entity = siblings.find((row) => row.id === id);
  const [title, setTitle] = useState(entity?.title ?? "");
  const [before, setBefore] = useState(() =>
    id
      ? (siblings[siblings.findIndex((row) => row.id === id) + 1]?.id ?? "")
      : "",
  );
  const heading =
    kind === "chapter"
      ? id
        ? say(locale, "Modifier le chapitre", "Edit chapter")
        : t.newChapter
      : id
        ? say(locale, "Modifier la scène", "Edit scene")
        : t.newScene;
  return (
    <ProjectFormDialog
      locale={locale}
      title={heading}
      onClose={onClose}
      disabled={!title.trim()}
      submitLabel={id ? t.save : t.add}
      onSave={async () => {
        if (kind === "chapter")
          await resourceCommand(
            id
              ? {
                  type: "chapter.rename",
                  id,
                  title: title.trim(),
                  beforeId: before || null,
                }
              : { type: "chapter.create", title: title.trim() },
          );
        else
          await resourceCommand(
            id
              ? {
                  type: "scene.update",
                  id,
                  chapterId: parent,
                  title: title.trim(),
                  beforeId: before || null,
                }
              : {
                  type: "scene.create",
                  chapterId: parent,
                  title: title.trim(),
                },
          );
      }}
    >
      <Field label={t.titleField}>
        <input
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      {kind === "scene" && (
        <Field label={say(locale, "Chapitre", "Chapter")}>
          <select
            value={parent}
            onChange={(e) => {
              setParent(e.target.value);
              setBefore("");
            }}
          >
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
      )}
      {id && (
        <Field label={say(locale, "Position", "Position")}>
          <select value={before} onChange={(e) => setBefore(e.target.value)}>
            {siblings
              .filter((row) => row.id !== id)
              .map((row) => (
                <option key={row.id} value={row.id}>
                  {say(locale, "Avant", "Before")} · {row.title}
                </option>
              ))}
            <option value="">{say(locale, "À la fin", "At the end")}</option>
          </select>
        </Field>
      )}
    </ProjectFormDialog>
  );
}
