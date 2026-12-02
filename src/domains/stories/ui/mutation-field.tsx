"use client";
import type { Locale } from "@/i18n/locales";
import type { Field } from "./mutation-form";
import {
  InlineImageField,
  type ImageContext,
  type ImageSelection,
} from "./inline-image-field";
import { workspaceCopy } from "./workspace-copy";
import { libraryCopy } from "./library-copy";
import { localeNames } from "@/i18n/locales";
export function MutationField({
  field,
  prefix,
  locale,
  values,
  files,
  onSet,
  onFile,
  imageContext,
  images,
  onImage,
}: {
  field: Field;
  prefix: string;
  locale: Locale;
  values: Record<string, string | readonly string[]>;
  files: Record<string, File>;
  onSet: (name: string, value: string | readonly string[]) => void;
  onFile: (name: string, file: File | undefined) => void;
  imageContext?: ImageContext | undefined;
  images: Record<string, ImageSelection | undefined>;
  onImage: (name: string, value: ImageSelection | undefined) => void;
}) {
  const w = workspaceCopy(locale),
    l = libraryCopy(locale);
  const id = `${prefix}-${field.name}`;
  const value = values[field.name] ?? "";
  const set = (value: string | readonly string[]) => onSet(field.name, value);
  if (field.type === "enum-values" && values.valueType !== "enum") return null;
  if (field.type === "language")
    return (
      <div className="field" key={id}>
        <label htmlFor={id}>{field.label}</label>
        <input type="hidden" name={field.name} value={String(value)} />
        <select
          id={id}
          value={value === "fr" || value === "en" ? value : "other"}
          onChange={(event) =>
            set(event.target.value === "other" ? "" : event.target.value)
          }
        >
          <option value="fr">{localeNames.fr}</option>
          <option value="en">{localeNames.en}</option>
          <option value="other">{l.otherLanguage}</option>
        </select>
        {value !== "fr" && value !== "en" && (
          <>
            <label htmlFor={`${id}-code`}>{l.languageCode}</label>
            <input
              id={`${id}-code`}
              required
              maxLength={64}
              value={String(value)}
              onChange={(event) => set(event.target.value)}
              autoCapitalize="none"
              spellCheck={false}
            />
            <p className="field-hint">{l.languageHint}</p>
          </>
        )}
      </div>
    );
  if (field.type === "image" && imageContext)
    return (
      <div key={id} className="field project-image-field">
        <label htmlFor={id}>{field.label}</label>
        <input type="hidden" name={field.name} value={String(value)} />
        <InlineImageField
          id={id}
          locale={locale}
          context={imageContext}
          value={String(value)}
          selection={images[field.name]}
          onChange={set}
          onSelection={(selection) => onImage(field.name, selection)}
        />
      </div>
    );
  if (field.type === "variable-value") {
    const type = String(values.valueType ?? "boolean");
    const options = [
      ...new Set(
        String(values.values ?? "")
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ];
    return (
      <div key={id} className="field">
        <label htmlFor={id}>{field.label}</label>
        {type === "boolean" ? (
          <select
            id={id}
            name={field.name}
            value={String(value)}
            onChange={(e) => set(e.target.value)}
          >
            <option value="false">{w.no}</option>
            <option value="true">{w.yes}</option>
          </select>
        ) : type === "enum" ? (
          <select
            id={id}
            name={field.name}
            required
            value={String(value)}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">{w.chooseValue}</option>
            {options.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={id}
            name={field.name}
            type={type === "integer" || type === "decimal" ? "number" : "text"}
            step={type === "integer" ? "1" : "any"}
            required={type !== "string"}
            maxLength={8000}
            value={String(value)}
            onChange={(e) => set(e.target.value)}
          />
        )}
      </div>
    );
  }
  if (field.type === "hidden")
    return (
      <input key={id} type="hidden" name={field.name} value={String(value)} />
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
              checked={Array.isArray(value) && value.includes(option.value)}
              onChange={(event) =>
                set(
                  event.target.checked
                    ? [...(Array.isArray(value) ? value : []), option.value]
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
        {field.name === "valueType" && (
          <p className="field-hint">
            {
              w[
                `${String(value)}Help` as
                  | "booleanHelp"
                  | "integerHelp"
                  | "decimalHelp"
                  | "stringHelp"
                  | "enumHelp"
              ]
            }
          </p>
        )}
        {field.name === "scope" && (
          <p className="field-hint">
            {value === "global"
              ? w.globalHelp
              : String(value).startsWith("character:")
                ? w.characterHelp
                : w.sceneHelp}
          </p>
        )}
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
      {field.type === "textarea" || field.type === "enum-values" ? (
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
            onFile(field.name, file);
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
          placeholder={field.placeholder}
          onChange={(e) => set(e.target.value)}
        />
      )}
      {field.hint && <p className="field-hint">{field.hint}</p>}
      {field.name === "valueType" && (
        <p className="field-hint">
          {
            w[
              `${String(value)}Help` as
                | "booleanHelp"
                | "integerHelp"
                | "decimalHelp"
                | "stringHelp"
                | "enumHelp"
            ]
          }
        </p>
      )}
      {field.name === "scope" && (
        <p className="field-hint">
          {value === "global"
            ? w.globalHelp
            : String(value).startsWith("character:")
              ? w.characterHelp
              : w.sceneHelp}
        </p>
      )}
      {field.type === "file" && files[field.name] && (
        <p className="field-hint">{files[field.name]?.name}</p>
      )}
    </div>
  );
}
