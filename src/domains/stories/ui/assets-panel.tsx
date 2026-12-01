import { randomUUID } from "node:crypto";
import Image from "next/image";
import type { DraftAsset } from "../model/schema";
import { assetAction } from "../actions";
import { ImageUploadForm, MutationForm, type Field } from "./mutation-form";
import type { EditorContext } from "./editor-context";
import { storyCopy } from "./copy";
export function AssetsPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale);
  const fields = (a?: DraftAsset): Field[] => [
    {
      name: "label",
      label: t.label,
      value: a?.label || "",
      required: true,
      maxLength: 200,
    },
    {
      name: "altText",
      label: t.alt,
      value: a?.altText || "",
      required: true,
      maxLength: 500,
    },
    {
      name: "rightsBasis",
      label: t.rights,
      type: "select",
      value: a?.rightsBasis || "original",
      options: [
        { value: "original", label: t.original },
        { value: "licensed", label: t.licensed },
        { value: "public-domain", label: t.publicDomain },
      ],
    },
    {
      name: "source",
      label: t.source,
      value: a?.source || "",
      maxLength: 2000,
    },
  ];
  return (
    <>
      <p className="notice">{t.imageHint}</p>
      <details className="add-entity">
        <summary>{t.upload}</summary>
        <ImageUploadForm
          locale={locale}
          storyId={draft.storyId}
          commandId={randomUUID()}
          revision={draft.revision}
          fields={[
            {
              name: "file",
              label: t.file,
              type: "file",
              accept: "image/jpeg,image/png,image/webp",
              required: true,
            },
            ...fields(),
          ]}
        />
      </details>
      {!draft.assets.length && <p>{t.noAssets}</p>}
      {draft.assets.map((a) => (
        <section className="author-section image-resource" key={a.id}>
          <h2>{a.label}</h2>
          {a.state === "ready" ? (
            <>
              <a
                href={`/${locale}/stories/${draft.storyId}/assets/${a.id}/file?variant=image`}
                target="_blank"
                rel="noreferrer"
              >
                <Image
                  unoptimized
                  src={`/${locale}/stories/${draft.storyId}/assets/${a.id}/file?variant=thumbnail`}
                  alt={a.altText}
                  width={Math.min(320, a.width)}
                  height={Math.round(
                    (a.height * Math.min(320, a.width)) / a.width,
                  )}
                />
              </a>
              <p className="field-hint">
                {a.width} × {a.height} · {Math.ceil(a.bytes / 1024)} Ko ·{" "}
                {t.ready}
              </p>
              <MutationForm
                locale={locale}
                fields={fields(a)}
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
            </>
          ) : (
            <p className="notice">
              {a.state === "pending" ? t.pending : t.removing}
            </p>
          )}
          <details className="danger-zone">
            <summary>{t.delete}</summary>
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
          </details>
        </section>
      ))}
    </>
  );
}
