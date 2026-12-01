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
    | "hidden";
  value?: string | readonly string[];
  options?: readonly { value: string; label: string }[];
  required?: boolean;
  maxLength?: number;
  hint?: string;
  accept?: string;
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
}: {
  locale: Locale;
  fields: readonly Field[];
  action: MutationAction;
  label: string;
  danger?: boolean;
  pendingLabel?: string;
}) {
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
  const [files, setFiles] = useState<Record<string, File>>({});
  const [state, submit, pending] = useActionState(
    async (previous: MutationState, form: FormData) => {
      for (const [name, file] of Object.entries(files)) form.set(name, file);
      const result = await boundAction(previous, form);
      if (result.destination) window.location.assign(result.destination);
      return result;
    },
    {},
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => submit(form));
      }}
      className="form-stack mutation-form"
    >
      <fieldset className="mutation-fields" disabled={!hydrated || pending}>
        {fields.map((field) => {
          const id = `${prefix}-${field.name}`;
          const value = values[field.name] ?? "";
          const set = (v: string | readonly string[]) =>
            setValues((prev) => ({ ...prev, [field.name]: v }));
          if (field.type === "hidden")
            return (
              <input
                key={id}
                type="hidden"
                name={field.name}
                value={String(value)}
              />
            );
          if (field.type === "checklist")
            return (
              <fieldset key={id} className="checklist">
                <legend>{field.label}</legend>
                {field.options?.map((option) => (
                  <label className="option" key={option.value}>
                    <input
                      type="checkbox"
                      name={field.name}
                      value={option.value}
                      checked={
                        Array.isArray(value) && value.includes(option.value)
                      }
                      onChange={(event) =>
                        set(
                          event.target.checked
                            ? [
                                ...(Array.isArray(value) ? value : []),
                                option.value,
                              ]
                            : (Array.isArray(value) ? value : []).filter(
                                (v) => v !== option.value,
                              ),
                        )
                      }
                    />
                    {option.label}
                  </label>
                ))}
                {field.hint && <p className="field-hint">{field.hint}</p>}
              </fieldset>
            );
          if (field.type === "checkbox")
            return (
              <label className="option" key={id}>
                <input
                  type="checkbox"
                  name={field.name}
                  value="yes"
                  checked={value === "yes"}
                  required={field.required}
                  onChange={(event) => set(event.target.checked ? "yes" : "")}
                />
                {field.label}
              </label>
            );
          return (
            <div key={id} className="field">
              <label htmlFor={id}>{field.label}</label>
              {field.type === "textarea" ? (
                <textarea
                  id={id}
                  name={field.name}
                  value={String(value)}
                  required={field.required}
                  maxLength={field.maxLength}
                  rows={4}
                  onChange={(e) => set(e.target.value)}
                />
              ) : field.type === "select" ? (
                <select
                  id={id}
                  name={field.name}
                  value={String(value)}
                  required={field.required}
                  onChange={(e) => set(e.target.value)}
                >
                  {field.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "file" ? (
                <input
                  id={id}
                  type="file"
                  name={field.name}
                  required={field.required && !files[field.name]}
                  accept={field.accept}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    setFiles((previous) => {
                      const next = { ...previous };
                      if (file) next[field.name] = file;
                      else delete next[field.name];
                      return next;
                    });
                  }}
                />
              ) : (
                <input
                  id={id}
                  type={field.type || "text"}
                  name={field.name}
                  value={String(value)}
                  required={field.required}
                  maxLength={field.maxLength}
                  onChange={(e) => set(e.target.value)}
                />
              )}
              {field.hint && <p className="field-hint">{field.hint}</p>}
              {field.type === "file" && files[field.name] && (
                <p className="field-hint">{files[field.name]?.name}</p>
              )}
            </div>
          );
        })}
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
        {pending ? pendingLabel || t.saving : label}
      </button>
    </form>
  );
}
export function ImageUploadForm({
  locale,
  storyId,
  commandId,
  revision,
  fields,
}: {
  locale: Locale;
  storyId: string;
  commandId: string;
  revision: number;
  fields: readonly Field[];
}) {
  const router = useRouter(),
    t = storyCopy(locale);
  const action: MutationAction = async (_prev, form) => {
    form.set("commandId", commandId);
    form.set("revision", String(revision));
    try {
      const response = await fetch(
        `/${locale}/stories/${storyId}/assets/upload`,
        { method: "POST", body: form },
      );
      const data: unknown = await response.json();
      if (response.ok) {
        router.replace(
          `/${locale}/stories/${storyId}?view=assets&notice=saved`,
        );
        router.refresh();
        return {};
      }
      if (
        data &&
        typeof data === "object" &&
        "error" in data &&
        typeof data.error === "string" &&
        Object.hasOwn(t.errors, data.error)
      )
        return { error: data.error as StoryError };
    } catch {
      /* Preserve the selected file and text so an interrupted upload can be retried. */
    }
    return { error: "unavailable" };
  };
  return (
    <MutationForm
      key={revision}
      locale={locale}
      fields={fields}
      action={action}
      label={t.upload}
      pendingLabel={t.uploading}
    />
  );
}
