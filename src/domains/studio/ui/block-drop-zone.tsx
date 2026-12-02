import { useState } from "react";
import { Plus } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
export interface InsertionTarget {
  after?: { blockId: string; portId: string };
  before?: { blockId: string };
}
export function BlockDropZone({
  locale,
  target,
  onDrop,
}: {
  locale: Locale;
  target?: InsertionTarget | undefined;
  onDrop: (type: string, target?: InsertionTarget) => void;
}) {
  const [active, setActive] = useState(false),
    t = studioPreferencesCopy(locale);
  return (
    <div
      className="sequence-drop-zone"
      data-active={active}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("application/unsent-block"))
          return;
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = "copy";
        setActive(true);
      }}
      onDragLeave={() => setActive(false)}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setActive(false);
        const type = event.dataTransfer.getData("application/unsent-block");
        if (type) onDrop(type, target);
      }}
    >
      <Plus size={14} aria-hidden="true" />
      <span>{t.drop}</span>
    </div>
  );
}
