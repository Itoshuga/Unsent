import { randomUUID } from "node:crypto";
import Image from "next/image";
import { assetAction } from "../actions";
import { MutationForm } from "./mutation-form";
import type { EditorContext } from "./editor-context";
import { storyCopy } from "./copy";
import { ProjectDialog } from "./project-dialog";
export function AssetsPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale);
  return (
    <div className="project-assets-grid">
      {!draft.assets.length && <p className="field-hint">{t.noAssets}</p>}
      {draft.assets.map((a) => (
        <section className="project-asset" key={a.id}>
          {a.state === "ready" ? (
            <Image
              unoptimized
              src={`/${locale}/stories/${draft.storyId}/assets/${a.id}/file?variant=thumbnail`}
              alt={a.altText}
              width={240}
              height={140}
            />
          ) : (
            <p>{a.state === "pending" ? t.pending : t.removing}</p>
          )}
          <h4>{a.label}</h4>
          <p className="field-hint">
            {a.width} × {a.height} · {Math.ceil(a.bytes / 1024)} Ko
          </p>
          <div className="project-asset-actions">
            {a.state === "ready" && (
              <ProjectDialog
                locale={locale}
                label={t.edit}
                title={`${t.edit} · ${a.label}`}
              >
                <MutationForm
                  clientNavigation
                  locale={locale}
                  fields={[
                    {
                      name: "label",
                      label: t.label,
                      value: a.label,
                      required: true,
                      maxLength: 200,
                    },
                    {
                      name: "altText",
                      label: t.alt,
                      value: a.altText,
                      required: true,
                      maxLength: 500,
                    },
                    {
                      name: "rightsBasis",
                      label: t.rights,
                      type: "select",
                      value: a.rightsBasis,
                      options: [
                        { value: "original", label: t.original },
                        { value: "licensed", label: t.licensed },
                        { value: "public-domain", label: t.publicDomain },
                      ],
                    },
                    {
                      name: "source",
                      label: t.source,
                      value: a.source,
                      maxLength: 2000,
                    },
                  ]}
                  label={t.save}
                  action={assetAction.bind(
                    null,
                    locale,
                    draft.storyId,
                    a.id,
                    draft.revision,
                    randomUUID(),
                    false,
                  )}
                />
              </ProjectDialog>
            )}
            <ProjectDialog
              locale={locale}
              label={t.delete}
              title={`${t.delete} · ${a.label}`}
              danger
            >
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
                label={t.delete}
                danger
                action={assetAction.bind(
                  null,
                  locale,
                  draft.storyId,
                  a.id,
                  draft.revision,
                  randomUUID(),
                  true,
                )}
              />
            </ProjectDialog>
          </div>
        </section>
      ))}
    </div>
  );
}
