import { useState } from "react";
import { Field } from "./blocks/shared";
import { studioCopy } from "./copy";
import type { Locale } from "@/i18n/locales";
export function BlockSelect({
  label,
  value,
  onChange,
  options,
  locale,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  options: readonly { id: string; label: string }[];
  locale: Locale;
  required?: boolean;
}) {
  const [query, setQuery] = useState(""),
    t = studioCopy(locale),
    matching = options.filter(
      (x) =>
        x.label
          .toLocaleLowerCase(locale)
          .includes(query.toLocaleLowerCase(locale)) || x.id.includes(query),
    ),
    shown = matching.slice(0, 100),
    selected = options.find((o) => o.id === value);
  if (selected && !shown.some((o) => o.id === selected.id))
    shown.unshift(selected);
  return (
    <div className="block-picker">
      {options.length > 100 && (
        <Field label={`${label} · ${t.search}`}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Field>
      )}
      <Field label={label}>
        <select
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{t.noTarget}</option>
          {shown.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      {matching.length > 100 && <small>100 / {matching.length}</small>}
    </div>
  );
}
