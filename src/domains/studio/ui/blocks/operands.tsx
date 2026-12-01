import type { JsonValue } from "@/core/shared/json";
import {
  definitionReference,
  variableKey,
  type VariableDefinition,
} from "@/core/story/variables";
import type { StudioScene } from "../../model/schema";
import type { Locale } from "@/i18n/locales";
import { studioCopy, say } from "../copy";
import { Field, record, text } from "./shared";
export const availableVariables = (source: StudioScene) =>
  source.context.variables.filter(
    (v) => v.scope !== "scene" || v.ownerId === source.scene.id,
  );
const key = (v: VariableDefinition) => variableKey(definitionReference(v));
export function VariablePicker({
  value,
  onChange,
  source,
  locale,
}: {
  value: JsonValue;
  onChange: (v: JsonValue, definition: VariableDefinition | undefined) => void;
  source: StudioScene;
  locale: Locale;
}) {
  const c = record(value),
    t = studioCopy(locale),
    variables = availableVariables(source);
  const selected = variables.find(
    (v) =>
      v.id === c.variableId &&
      v.scope === c.scope &&
      (v.scope === "global" || v.ownerId === c.ownerId),
  );
  return (
    <Field label={t.variable}>
      <select
        required
        value={selected ? key(selected) : ""}
        onChange={(e) => {
          const v = variables.find((v) => key(v) === e.target.value);
          onChange(v ? definitionReference(v) : {}, v);
        }}
      >
        <option value="">{t.choose}</option>
        {variables.map((v) => (
          <option key={key(v)} value={key(v)}>
            {v.name} ·{" "}
            {v.scope === "global"
              ? say(locale, "Histoire", "Story")
              : v.scope === "character"
                ? source.context.characters.find((c) => c.id === v.ownerId)
                    ?.displayName
                : source.context.chapters
                    .flatMap((c) => c.scenes)
                    .find((s) => s.id === v.ownerId)?.title}
          </option>
        ))}
      </select>
    </Field>
  );
}
export function OperandEditor({
  value,
  onChange,
  source,
  locale,
  definition,
}: {
  value: JsonValue;
  onChange: (v: JsonValue) => void;
  source: StudioScene;
  locale: Locale;
  definition?: VariableDefinition | undefined;
}) {
  const t = studioCopy(locale),
    c = record(value),
    kind = c.kind === "variable" ? "variable" : "literal",
    valueType = text(c.valueType) || definition?.type || "string";
  return (
    <div className="operand-fields">
      <Field label={t.value}>
        <select
          value={kind}
          onChange={(e) =>
            onChange(
              e.target.value === "variable"
                ? { kind: "variable", scope: "global", variableId: "" }
                : {
                    kind: "literal",
                    valueType: definition?.type ?? "string",
                    value: definition?.initialValue ?? "",
                  },
            )
          }
        >
          <option value="literal">{t.literal}</option>
          <option value="variable">{t.reference}</option>
        </select>
      </Field>
      {kind === "variable" ? (
        <VariablePicker
          value={c}
          source={source}
          locale={locale}
          onChange={(v) => onChange({ kind: "variable", ...record(v) })}
        />
      ) : (
        <>
          <Field label={t.valueType}>
            <select
              value={valueType}
              disabled={!!definition}
              onChange={(e) =>
                onChange({
                  kind: "literal",
                  valueType: e.target.value,
                  value:
                    e.target.value === "boolean"
                      ? false
                      : ["integer", "decimal"].includes(e.target.value)
                        ? 0
                        : "",
                })
              }
            >
              {["boolean", "integer", "decimal", "string", "enum"].map((v) => (
                <option key={v} value={v}>
                  {locale === "fr"
                    ? ({
                        boolean: "Booléen",
                        integer: "Nombre entier",
                        decimal: "Nombre décimal",
                        string: "Texte",
                        enum: "Énumération",
                      }[v] ?? v)
                    : ({
                        boolean: "Boolean",
                        integer: "Integer",
                        decimal: "Decimal",
                        string: "Text",
                        enum: "Enumeration",
                      }[v] ?? v)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.literal}>
            {valueType === "boolean" ? (
              <select
                value={String(c.value ?? false)}
                onChange={(e) =>
                  onChange({ ...c, value: e.target.value === "true" })
                }
              >
                <option value="true">{t.yes}</option>
                <option value="false">{t.no}</option>
              </select>
            ) : valueType === "enum" && definition?.values ? (
              <select
                value={text(c.value)}
                onChange={(e) => onChange({ ...c, value: e.target.value })}
              >
                {definition.values.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <input
                required={valueType !== "string"}
                type={
                  ["integer", "decimal"].includes(valueType) ? "number" : "text"
                }
                step={valueType === "integer" ? "1" : "any"}
                maxLength={8000}
                value={typeof c.value === "number" ? c.value : text(c.value)}
                onChange={(e) =>
                  onChange({
                    ...c,
                    value:
                      ["integer", "decimal"].includes(valueType) &&
                      e.target.value !== ""
                        ? Number(e.target.value)
                        : e.target.value,
                  })
                }
              />
            )}
          </Field>
        </>
      )}
    </div>
  );
}
