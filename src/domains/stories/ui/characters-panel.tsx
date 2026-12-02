import { randomUUID } from "node:crypto";
import type { DraftCharacter } from "../model/schema";
import type { Field } from "./mutation-form";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
import { DeleteEntity, EditorForm, type EditorContext } from "./editor-context";
import { ProjectDialog } from "./project-dialog";
import { PanelHeading, CharacterAvatar } from "./project-components";
export function CharactersPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    w = workspaceCopy(locale);
  const fields = (c?: DraftCharacter): Field[] => [
    {
      name: "displayName",
      label: t.name,
      value: c?.displayName || "",
      required: true,
      maxLength: 80,
    },
    {
      name: "avatarAssetId",
      label: t.avatar,
      type: "image",
      value: c?.avatarAssetId || "",
    },
    {
      name: "biography",
      label: t.biography,
      type: "textarea",
      value: c?.biography || "",
      maxLength: 4000,
    },
    {
      name: "fictionalPhone",
      label: t.phone,
      value: c?.fictionalPhone || "",
      maxLength: 40,
    },
    {
      name: "color",
      label: t.color,
      type: "color",
      value: c?.color || "#386b34",
    },
  ];
  return (
    <>
      <PanelHeading
        title={t.characters}
        description={w.charactersIntro}
        action={
          <ProjectDialog
            locale={locale}
            label={t.newCharacter}
            title={t.newCharacter}
            primary
          >
            <EditorForm
              context={context}
              kind="character.save"
              id={randomUUID()}
              fields={fields()}
              label={t.add}
            />
          </ProjectDialog>
        }
      />
      <div className="project-entity-grid">
        {draft.characters.map((c) => (
          <section className="author-section project-entity" key={c.id}>
            <header>
              <CharacterAvatar
                locale={locale}
                storyId={draft.storyId}
                name={c.displayName}
                assetId={c.avatarAssetId}
                color={c.color}
              />
              <div>
                <h3>{c.displayName}</h3>
                {draft.settings.playerCharacterId === c.id && (
                  <span className="project-badge">{t.playerHint}</span>
                )}
              </div>
            </header>
            <p className="project-entity-description">
              {c.biography || w.noBiography}
            </p>
            {c.fictionalPhone && (
              <p className="project-entity-note">{c.fictionalPhone}</p>
            )}
            <footer>
              <ProjectDialog
                locale={locale}
                label={t.edit}
                title={`${t.edit} · ${c.displayName}`}
              >
                <EditorForm
                  context={context}
                  kind="character.save"
                  id={c.id}
                  fields={fields(c)}
                />
              </ProjectDialog>
              {draft.settings.playerCharacterId !== c.id ? (
                <DeleteEntity
                  context={context}
                  kind="character.delete"
                  id={c.id}
                />
              ) : (
                <span className="project-protected" title={w.playerProtected}>
                  {t.playerHint}
                </span>
              )}
            </footer>
          </section>
        ))}
      </div>
    </>
  );
}
