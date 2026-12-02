import { useState } from "react";
import { Library, Plus, Search, X } from "lucide-react";
import { builtinRegistry } from "@/core/blocks/builtins";
import type { Locale } from "@/i18n/locales";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { say } from "./copy";
import { blockContributions } from "./blocks/registry";
import "./panels-workspace.css";

const categories = new Map(
  builtinRegistry.modules.map((module) => [module.type, module.category]),
);
const groups = [
  {
    fr: "Messages et rythme",
    en: "Messages & timing",
    categories: ["communication", "immersion"],
  },
  { fr: "Choix et logique", en: "Choices & logic", categories: ["logic"] },
  { fr: "Déroulement", en: "Story flow", categories: ["system"] },
];
function searchable(value: string, locale: Locale) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase(locale);
}

export function BlockLibrary({
  locale,
  onCreate,
  compact = false,
}: {
  locale: Locale;
  onCreate: (type: string) => void;
  compact?: boolean;
}) {
  const w = studioPreferencesCopy(locale);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const needle = searchable(query.trim(), locale);
  const items = blockContributions.filter((c) =>
    searchable(c.title(locale) + " " + c.description(locale), locale).includes(
      needle,
    ),
  );
  return (
    <div className="studio-palette">
      <div className="palette-heading">
        <Library size={19} aria-hidden="true" />
        <h2>{say(locale, "Bibliothèque de blocs", "Block library")}</h2>
      </div>
      <div className="palette-search">
        <Search size={16} aria-hidden="true" />
        <input
          aria-label={w.search}
          placeholder={say(
            locale,
            "Chercher un type de bloc",
            "Find a block type",
          )}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label={say(locale, "Effacer la recherche", "Clear search")}
            onClick={() => setQuery("")}
          >
            <X size={15} />
          </button>
        )}
      </div>
      <p className="palette-instructions">
        {compact
          ? w.touchHint
          : say(
              locale,
              "Double-cliquez sur un bloc, glissez-le ou utilisez +.",
              "Double-click a block, drag it, or use +.",
            )}
      </p>
      <div className="studio-library palette-groups">
        {groups.map((group) => {
          const grouped = items.filter((c) =>
            group.categories.includes(categories.get(c.type) ?? ""),
          );
          if (!grouped.length) return null;
          return (
            <section key={group.en} className="palette-group">
              <h3>{group[locale]}</h3>
              {grouped.map((c) => {
                const title = c.title(locale);
                const active = selected === c.type;
                const description = c.description(locale);
                return (
                  <div
                    className={`palette-row tone-${c.tone}`}
                    key={c.type}
                    data-active={active}
                  >
                    <button
                      type="button"
                      className="library-block palette-item"
                      aria-pressed={compact ? undefined : active}
                      title={description}
                      draggable={!compact}
                      onDragStart={(event) => {
                        event.dataTransfer.setData(
                          "application/unsent-block",
                          c.type,
                        );
                        event.dataTransfer.effectAllowed = "copy";
                      }}
                      onClick={(event) => {
                        if (compact || event.detail === 0) onCreate(c.type);
                        else setSelected(c.type);
                      }}
                      onDoubleClick={() => {
                        if (!compact) onCreate(c.type);
                      }}
                    >
                      <span className="library-icon">
                        <c.icon size={17} aria-hidden="true" />
                      </span>
                      <strong>{title}</strong>
                      {compact && <Plus size={16} aria-hidden="true" />}
                    </button>
                    {!compact && (
                      <button
                        type="button"
                        className="palette-add"
                        aria-label={
                          say(locale, "Ajouter", "Add") + " · " + title
                        }
                        title={say(locale, "Ajouter", "Add") + " · " + title}
                        onClick={(e) => {
                          if (e.detail <= 1) onCreate(c.type);
                        }}
                      >
                        <Plus size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          );
        })}
        {!compact &&
          selected &&
          items.some((item) => item.type === selected) && (
            <p className="palette-selected-description" aria-live="polite">
              {items
                .find((item) => item.type === selected)
                ?.description(locale)}
            </p>
          )}
        {!items.length && (
          <p className="palette-empty" role="status">
            {w.noResults}
          </p>
        )}
      </div>
    </div>
  );
}
