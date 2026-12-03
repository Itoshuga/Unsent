import { useRef, useEffect } from "react";
import Link from "next/link";
import { Settings2, Users } from "lucide-react";
import type { StudioEditor } from "./use-studio-editor";
import { editorPlacementSchema } from "@/domains/preferences/model/studio-preferences";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
export function StudioPreferencesMenu({ editor }: { editor: StudioEditor }) {
  const t = studioPreferencesCopy(editor.locale),
    menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (menu.current && !menu.current.contains(e.target as Node))
        menu.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return (
    <details
      ref={menu}
      className="studio-preferences-menu"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.open = false;
          e.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label={t.account} title={t.account}>
        <Settings2 size={18} />
      </summary>
      <div>
        <label htmlFor="studio-editor-placement">{t.placement}</label>
        <select
          id="studio-editor-placement"
          value={editor.editorPlacement}
          disabled={editor.savingPlacement}
          onChange={(e) => {
            const parsed = editorPlacementSchema.safeParse(e.target.value);
            if (parsed.success) void editor.changePlacement(parsed.data);
          }}
        >
          {(["inline", "sidebar", "dialog"] as const).map((mode) => (
            <option key={mode} value={mode}>
              {t[mode]}
            </option>
          ))}
        </select>
        <p>{t[`${editor.editorPlacement}Hint`]}</p>
        <button
          type="button"
          className="studio-text-button"
          onClick={() => {
            if (menu.current) menu.current.open = false;
            editor.openResources();
          }}
        >
          <Users size={15} />
          {t.resources}
        </button>
        <Link
          href={`/${editor.locale}/preferences#studio-preferences`}
          onNavigate={(e) => {
            if (!editor.canNavigate()) e.preventDefault();
          }}
        >
          {t.account}
        </Link>
      </div>
    </details>
  );
}
