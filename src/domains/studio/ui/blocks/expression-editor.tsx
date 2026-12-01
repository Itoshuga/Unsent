import type { JsonValue } from "@/core/shared/json";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../../model/schema";
import { studioCopy } from "../copy";
import { Field, record, list, text } from "./shared";
import { OperandEditor } from "./operands";
export const defaultExpression = (): JsonValue => ({
  op: "eq",
  left: { kind: "literal", valueType: "boolean", value: true },
  right: { kind: "literal", valueType: "boolean", value: true },
});
export function ExpressionEditor({
  value,
  onChange,
  source,
  locale,
  depth = 0,
}: {
  value: JsonValue;
  onChange: (v: JsonValue) => void;
  source: StudioScene;
  locale: Locale;
  depth?: number;
}) {
  const t = studioCopy(locale),
    c = record(value),
    op = text(c.op) || "eq",
    terms = list(c.terms),
    mode = ["all", "any", "not"].includes(op) ? op : "compare";
  return (
    <fieldset className="expression-editor">
      <legend>{t.conditional}</legend>
      <Field label={t.logic}>
        <select
          value={mode}
          onChange={(e) => {
            const next = e.target.value;
            onChange(
              next === "compare"
                ? defaultExpression()
                : next === "not"
                  ? { op: next, term: defaultExpression() }
                  : { op: next, terms: [defaultExpression()] },
            );
          }}
        >
          <option value="compare">{t.comparison}</option>
          <option value="all" disabled={depth >= 14}>
            {t.all}
          </option>
          <option value="any" disabled={depth >= 14}>
            {t.any}
          </option>
          <option value="not" disabled={depth >= 14}>
            {t.not}
          </option>
        </select>
      </Field>
      {mode === "compare" ? (
        <>
          <fieldset>
            <legend>{t.left}</legend>
            <OperandEditor
              value={c.left ?? {}}
              onChange={(v) => onChange({ ...c, left: v })}
              source={source}
              locale={locale}
            />
          </fieldset>
          <Field label={t.operator}>
            <select
              value={op}
              onChange={(e) => onChange({ ...c, op: e.target.value })}
            >
              {["eq", "ne", "gt", "gte", "lt", "lte"].map((v, i) => (
                <option key={v} value={v}>
                  {["=", "≠", ">", "≥", "<", "≤"][i]}
                </option>
              ))}
            </select>
          </Field>
          <fieldset>
            <legend>{t.right}</legend>
            <OperandEditor
              value={c.right ?? {}}
              onChange={(v) => onChange({ ...c, right: v })}
              source={source}
              locale={locale}
            />
          </fieldset>
        </>
      ) : mode === "not" ? (
        <ExpressionEditor
          value={c.term ?? defaultExpression()}
          onChange={(v) => onChange({ ...c, term: v })}
          source={source}
          locale={locale}
          depth={depth + 1}
        />
      ) : (
        <>
          {terms.map((v, i) => (
            <div key={i}>
              <ExpressionEditor
                value={v}
                onChange={(v) =>
                  onChange({
                    ...c,
                    terms: terms.map((old, j) => (j === i ? v : old)),
                  })
                }
                source={source}
                locale={locale}
                depth={depth + 1}
              />
              <button
                type="button"
                className="studio-text-button"
                disabled={terms.length <= 1}
                onClick={() =>
                  onChange({ ...c, terms: terms.filter((_, j) => j !== i) })
                }
              >
                {t.removeTerm} {i + 1}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="studio-text-button"
            disabled={terms.length >= 20}
            onClick={() =>
              onChange({ ...c, terms: [...terms, defaultExpression()] })
            }
          >
            {t.addTerm}
          </button>
        </>
      )}
    </fieldset>
  );
}
