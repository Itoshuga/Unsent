import { Plus } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { studioCopy } from "./copy";
import { blockContributions } from "./blocks/registry";
export function BlockLibrary({
  locale,
  onCreate,
}: {
  locale: Locale;
  onCreate: (type: string) => void;
}) {
  const t = studioCopy(locale);
  return (
    <>
      <div className="studio-panel-heading">
        <div>
          <p className="studio-overline">{t.studio}</p>
          <h2>{t.blocks}</h2>
        </div>
        <Plus size={18} />
      </div>
      <div className="studio-library">
        {blockContributions.map((c) => (
          <button
            type="button"
            className={`library-block tone-${c.tone}`}
            key={c.type}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/unsent-block", c.type);
              e.dataTransfer.effectAllowed = "copy";
            }}
            onClick={() => onCreate(c.type)}
          >
            <span className="library-icon">
              <c.icon size={19} />
            </span>
            <span>
              <strong>{c.title(locale)}</strong>
              <small>{c.description(locale)}</small>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
