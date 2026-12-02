import { useState } from "react";
import { Search, GripVertical, Plus } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { studioCopy } from "./copy";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { blockContributions } from "./blocks/registry";
export function BlockLibrary({
  locale,
  onCreate,
  compact = false,
}: {
  locale: Locale;
  onCreate: (type: string) => void;
  compact?: boolean;
}) {
  const t = studioCopy(locale),
    w = studioPreferencesCopy(locale),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState("");
  const items = blockContributions.filter((c) =>
    `${c.title(locale)} ${c.description(locale)}`
      .toLocaleLowerCase(locale)
      .includes(query.toLocaleLowerCase(locale)),
  );
  return (
    <>
      <div className="studio-panel-heading">
        <div>
          <p className="studio-overline">{t.studio}</p>
          <h2>{t.blocks}</h2>
        </div>
        <Plus size={18} />
      </div>
      <p className="studio-library-hint">
        {compact ? w.touchHint : w.libraryHint}
      </p>
      <label className="studio-library-search">
        <Search size={15} />
        <input
          aria-label={w.search}
          placeholder={w.search}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="studio-library">
        {items.map((c) => (
          <button
            type="button"
            className={`library-block tone-${c.tone}`}
            data-active={selected === c.type}
            key={c.type}
            draggable
            onDragStart={(e) => {
              setSelected(c.type);
              e.dataTransfer.setData("application/unsent-block", c.type);
              e.dataTransfer.effectAllowed = "copy";
            }}
            onClick={(e) => {
              setSelected(c.type);
              if (compact || e.detail === 0) onCreate(c.type);
            }}
            onDoubleClick={() => {
              if (!compact) onCreate(c.type);
            }}
          >
            <span className="library-icon">
              <c.icon size={19} />
            </span>
            <span>
              <strong>{c.title(locale)}</strong>
              <small>{c.description(locale)}</small>
            </span>
            <GripVertical
              className="library-grip"
              size={14}
              aria-hidden="true"
            />
          </button>
        ))}
        {!items.length && <p className="studio-hint">{w.noResults}</p>}
      </div>
    </>
  );
}
