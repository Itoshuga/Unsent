import { EditorForm, titleField, type EditorContext } from "./editor-context";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
import { PanelHeading } from "./project-components";
export function OverviewPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    w = workspaceCopy(locale),
    m = draft.metadata;
  return (
    <>
      <PanelHeading title={t.metadata} description={w.metadataIntro} />
      <EditorForm
        context={context}
        kind="metadata.update"
        fields={[
          { ...titleField(t.titleField, m.title), group: w.identity },
          {
            name: "language",
            label: w.language,
            type: "language",
            value: m.language,
            required: true,
            maxLength: 64,
            group: w.identity,
          },
          {
            name: "coverAssetId",
            label: t.cover,
            type: "image",
            value: m.coverAssetId || "",
            group: w.identity,
          },
          {
            name: "synopsis",
            label: t.synopsis,
            type: "textarea",
            value: m.synopsis,
            maxLength: 2000,
            group: w.writing,
          },
          {
            name: "description",
            label: t.description,
            type: "textarea",
            value: m.description,
            maxLength: 20000,
            group: w.writing,
          },
          {
            name: "genres",
            label: w.genres,
            value: m.genres.join(", "),
            maxLength: 2600,
            hint: w.genresHint,
            group: w.discovery,
          },
          {
            name: "tags",
            label: w.tags,
            value: m.tags.join(", "),
            maxLength: 4100,
            hint: w.tagsHint,
            group: w.discovery,
          },
          {
            name: "ageRating",
            label: t.age,
            type: "select",
            value: m.ageRating,
            options: [
              { value: "unrated", label: t.unrated },
              { value: "all", label: t.all },
              ...["12", "16", "18"].map((v) => ({ value: v, label: v + "+" })),
            ],
            group: w.discovery,
          },
          {
            name: "contentWarnings",
            label: w.warnings,
            type: "textarea",
            value: m.contentWarnings.join("\n"),
            maxLength: 10100,
            hint: w.warningsHint,
            group: w.discovery,
          },
          {
            name: "entrySceneId",
            label: t.entry,
            type: "select",
            value: draft.entrySceneId || "",
            options: [
              { value: "", label: t.none },
              ...draft.chapters.flatMap((c) =>
                c.scenes.map((s) => ({
                  value: s.id,
                  label: `${c.title} / ${s.title}`,
                })),
              ),
            ],
            hint: w.entryHint,
            group: w.reading,
          },
        ]}
      />
    </>
  );
}
