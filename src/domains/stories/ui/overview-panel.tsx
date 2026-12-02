import { phoneApps, appName } from "@/domains/player/ui/apps";
import Link from "next/link";
import { playerCopy } from "@/domains/player/ui/copy";
import { randomUUID } from "node:crypto";
import { MutationForm } from "./mutation-form";
import { storyCopy } from "./copy";
import { EditorForm, titleField, type EditorContext } from "./editor-context";
import { deleteStoryAction, duplicateStoryAction } from "../actions";
export function OverviewPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    m = draft.metadata;
  const images = [
    { value: "", label: t.none },
    ...draft.assets
      .filter((a) => a.state === "ready")
      .map((a) => ({ value: a.id, label: a.label })),
  ];
  return (
    <>
      <p>
        <Link
          className="button button-primary"
          href={`/${locale}/stories/${draft.storyId}/player`}
        >
          {playerCopy(locale).previewAction}
        </Link>
      </p>
      <EditorForm
        context={context}
        kind="metadata.update"
        fields={[
          titleField(t.titleField, m.title),
          {
            name: "synopsis",
            label: t.synopsis,
            type: "textarea",
            value: m.synopsis,
            maxLength: 2000,
          },
          {
            name: "description",
            label: t.description,
            type: "textarea",
            value: m.description,
            maxLength: 20000,
          },
          {
            name: "language",
            label: t.language,
            value: m.language,
            required: true,
            maxLength: 64,
          },
          {
            name: "genres",
            label: t.genres,
            value: m.genres.join(", "),
            maxLength: 2600,
          },
          {
            name: "tags",
            label: t.tags,
            value: m.tags.join(", "),
            maxLength: 4100,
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
          },
          {
            name: "contentWarnings",
            label: t.warnings,
            type: "textarea",
            value: m.contentWarnings.join("\n"),
            maxLength: 10100,
          },
          {
            name: "coverAssetId",
            label: t.cover,
            type: "select",
            value: m.coverAssetId || "",
            options: images,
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
          },
        ]}
      />
      <section className="author-section">
        <h2>{t.duplicate}</h2>
        <MutationForm
          locale={locale}
          fields={[titleField(t.duplicateTitle, `${m.title} (${t.duplicate})`)]}
          label={t.duplicate}
          action={duplicateStoryAction.bind(
            null,
            locale,
            draft.storyId,
            randomUUID(),
            draft.revision,
            randomUUID(),
          )}
        />
      </section>
      <details className="danger-zone">
        <summary>{t.deleteStory}</summary>
        <p>{t.storyDeleteHint}</p>
        <MutationForm
          locale={locale}
          fields={[
            {
              name: "confirm",
              label: t.confirm,
              type: "checkbox",
              required: true,
            },
          ]}
          label={t.deleteStory}
          danger
          action={deleteStoryAction.bind(
            null,
            locale,
            draft.storyId,
            draft.revision,
            randomUUID(),
          )}
        />
      </details>
    </>
  );
}
export function SettingsPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale);
  return (
    <>
      <p className="notice">{t.settingsHint}</p>
      <EditorForm
        context={context}
        kind="settings.update"
        fields={[
          {
            name: "playerCharacterId",
            label: t.playerCharacter,
            type: "select",
            value: draft.settings.playerCharacterId,
            options: draft.characters.map((c) => ({
              value: c.id,
              label: c.displayName,
            })),
          },
          {
            name: "enabledApps",
            label: playerCopy(locale).apps,
            type: "checklist",
            value: draft.settings.enabledApps,
            options: phoneApps.map(({ id }) => ({
              value: id,
              label: appName(id, locale),
            })),
          },
          {
            name: "defaultPacing",
            label: t.pacing,
            type: "select",
            value: draft.settings.defaultPacing,
            options: ["standard", "slow", "fast"].map((v) => ({
              value: v,
              label: t[v as "standard" | "slow" | "fast"],
            })),
          },
        ]}
      />
    </>
  );
}
