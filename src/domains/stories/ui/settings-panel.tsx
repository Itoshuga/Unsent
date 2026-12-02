import { randomUUID } from "node:crypto";
import { phoneApps, appName } from "@/domains/player/ui/apps";
import { playerCopy } from "@/domains/player/ui/copy";
import { deleteStoryAction, duplicateStoryAction } from "../actions";
import { EditorForm, titleField, type EditorContext } from "./editor-context";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
import { PanelHeading } from "./project-components";
import { ProjectDialog } from "./project-dialog";
import { MutationForm } from "./mutation-form";
import { AssetsPanel } from "./assets-panel";
export function SettingsPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    w = workspaceCopy(locale);
  return (
    <>
      <PanelHeading title={t.settings} description={w.settingsIntro} />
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
            group: w.experience,
          },
          {
            name: "defaultPacing",
            label: t.pacing,
            type: "select",
            value: draft.settings.defaultPacing,
            options: (["standard", "slow", "fast"] as const).map((v) => ({
              value: v,
              label: t[v],
            })),
            group: w.experience,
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
            hint: w.experienceHint,
            group: w.experience,
          },
        ]}
      />
      <section className="project-settings-section">
        <h3>{w.projectActions}</h3>
        <div className="project-setting-row">
          <div>
            <h4>{t.duplicate}</h4>
            <p>{w.duplicateHint}</p>
          </div>
          <ProjectDialog
            locale={locale}
            label={t.duplicate}
            title={t.duplicate}
          >
            <MutationForm
              clientNavigation
              locale={locale}
              fields={[
                titleField(
                  t.duplicateTitle,
                  `${draft.metadata.title} (${t.duplicate})`,
                ),
              ]}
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
          </ProjectDialog>
        </div>
      </section>
      <details className="project-media-management" open={context.mediaOpen}>
        <summary>
          {w.mediaManagement}
          <span>{draft.assets.length}</span>
        </summary>
        <p className="field-hint">{w.mediaHint}</p>
        <AssetsPanel context={context} />
      </details>
      <section className="project-settings-section project-danger">
        <div className="project-setting-row">
          <div>
            <h3>{w.danger}</h3>
            <p>{w.dangerHint}</p>
          </div>
          <ProjectDialog
            locale={locale}
            label={t.deleteStory}
            title={t.deleteStory}
            danger
          >
            <p className="project-dialog-hint">{t.storyDeleteHint}</p>
            <MutationForm
              clientNavigation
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
          </ProjectDialog>
        </div>
      </section>
      <details className="project-technical">
        <summary>{w.projectInfo}</summary>
        <p>
          {t.revision} {draft.revision}
        </p>
      </details>
    </>
  );
}
