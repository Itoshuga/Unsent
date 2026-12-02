"use client";
import {
  useActionState,
  useId,
  useState,
  startTransition,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { storyCopy } from "./copy";
import type { Locale } from "@/i18n/locales";
import type { StoryError } from "../model/faults";
import { type ImageContext } from "./inline-image-field";
import { workspaceCopy } from "./workspace-copy";
import { MutationField } from "./mutation-field";
import { useInlineImageUploads } from "./use-inline-image-uploads";
import { ImageUploadFault } from "./private-image-upload";
export interface MutationState {
  error?: StoryError;
  destination?: string;
}
export interface Field {
  name: string;
  label: string;
  type?:
    | "text"
    | "textarea"
    | "select"
    | "checklist"
    | "checkbox"
    | "color"
    | "file"
    | "hidden"
    | "image"
    | "variable-value"
    | "enum-values"
    | "language";
  value?: string | readonly string[];
  options?: readonly { value: string; label: string }[];
  required?: boolean;
  maxLength?: number;
  hint?: string;
  accept?: string;
  group?: string;
  placeholder?: string;
}
export type MutationAction = (
  previous: MutationState,
  form: FormData,
) => Promise<MutationState>;
const subscribeHydration = () => () => {};
const clientHydration = () => true;
const serverHydration = () => false;
export function MutationForm({
  locale,
  fields,
  action,
  label,
  danger = false,
  pendingLabel,
  clientNavigation = false,
  imageContext,
}: {
  locale: Locale;
  fields: readonly Field[];
  action: MutationAction;
  label: string;
  danger?: boolean;
  pendingLabel?: string;
  clientNavigation?: boolean;
  imageContext?: ImageContext | undefined;
}) {
  const router = useRouter(),
    w = workspaceCopy(locale);
  const t = storyCopy(locale),
    prefix = useId();
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    clientHydration,
    serverHydration,
  );
  const [values, setValues] = useState<
    Record<string, string | readonly string[]>
  >(() =>
    Object.fromEntries(
      fields.map((f) => [
        f.name,
        f.value ?? (f.type === "checklist" ? [] : ""),
      ]),
    ),
  );
  // Keep the command and its base revision tied to the displayed inputs.
  // A failed server action can rerender newer server props before the user reloads.
  const [boundAction] = useState(() => action);
  const { images, setImages, uploadImages } = useInlineImageUploads(
    locale,
    imageContext,
  );
  const [files, setFiles] = useState<Record<string, File>>({});
  const [state, submit, pending] = useActionState(
    async (previous: MutationState, form: FormData) => {
      for (const [name, file] of Object.entries(files)) form.set(name, file);
      try {
        await uploadImages(form);
        const result = await boundAction(previous, form);
        if (result.destination) {
          if (clientNavigation) router.push(result.destination);
          else window.location.assign(result.destination);
        }
        return result;
      } catch (error) {
        return {
          error:
            error instanceof ImageUploadFault
              ? error.code
              : ("unavailable" as const),
        };
      }
    },
    {},
  );
  const groups: { title: string | undefined; fields: Field[] }[] = [];
  for (const field of fields) {
    const last = groups.at(-1);
    if (last && last.title === field.group) last.fields.push(field);
    else groups.push({ title: field.group, fields: [field] });
  }
  const setField = (name: string, value: string | readonly string[]) =>
    setValues((prev) => {
      if (name === "valueType")
        return {
          ...prev,
          valueType: value,
          initialValue:
            value === "boolean"
              ? "false"
              : value === "integer" || value === "decimal"
                ? "0"
                : value === "enum"
                  ? (String(prev.values ?? "")
                      .split("\n")
                      .filter(Boolean)[0] ?? "")
                  : "",
        };
      return { ...prev, [name]: value };
    });
  const renderField = (field: Field) => (
    <MutationField
      key={field.name}
      field={field}
      prefix={prefix}
      locale={locale}
      values={values}
      files={files}
      onSet={setField}
      imageContext={imageContext}
      images={images}
      onImage={(name, selection) =>
        setImages((prev) => ({ ...prev, [name]: selection }))
      }
      onFile={(name, file) =>
        setFiles((prev) => {
          const next = { ...prev };
          if (file) next[name] = file;
          else delete next[name];
          return next;
        })
      }
    />
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => submit(form));
      }}
      className="form-stack mutation-form"
      aria-busy={pending}
      onInvalidCapture={(event) => {
        let parent = (event.target as HTMLElement).closest("details");
        while (parent) {
          parent.open = true;
          parent = parent.parentElement?.closest("details") ?? null;
        }
      }}
    >
      <fieldset className="mutation-fields" disabled={!hydrated || pending}>
        {groups.map((group, index) =>
          group.title ? (
            <section className="project-form-section" key={index}>
              <h3>{group.title}</h3>
              <div>{group.fields.map(renderField)}</div>
            </section>
          ) : (
            group.fields.map(renderField)
          ),
        )}
      </fieldset>
      {state.error && (
        <div className="notice notice-error" role="alert">
          <p>{t.errors[state.error]}</p>
          {state.error === "conflict" && <a href="">{t.reload}</a>}
        </div>
      )}
      <button
        className={`button ${danger ? "button-danger" : "button-primary"}`}
        disabled={pending || !hydrated}
        type="submit"
      >
        {pending
          ? Object.values(images).some(Boolean)
            ? w.imageProcessing
            : pendingLabel || t.saving
          : label}
      </button>
    </form>
  );
}
