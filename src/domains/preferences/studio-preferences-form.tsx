"use client";
import { useActionState } from "react";
import { Blocks, PanelRight, AppWindow } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type {
  EditorPlacement,
  StudioPreferencesState,
} from "./model/studio-preferences";
import { studioPreferencesCopy } from "./studio-copy";
import { saveStudioPreferences } from "./studio-actions";
import "./studio-preferences.css";
const icons = { inline: Blocks, sidebar: PanelRight, dialog: AppWindow };
export function StudioPreferencesForm({
  locale,
  value,
}: {
  locale: Locale;
  value: EditorPlacement;
}) {
  const t = studioPreferencesCopy(locale);
  const [state, action, pending] = useActionState<
    StudioPreferencesState,
    FormData
  >(saveStudioPreferences, {});
  return (
    <form
      action={action}
      className="studio-preferences-form"
      aria-busy={pending}
    >
      <fieldset disabled={pending}>
        <legend>{t.placement}</legend>
        <div className="studio-placement-options">
          {(["inline", "sidebar", "dialog"] as const).map((mode) => {
            const Icon = icons[mode];
            return (
              <label key={mode}>
                <input
                  type="radio"
                  name="editorPlacement"
                  value={mode}
                  defaultChecked={mode === value}
                  required
                />
                <Icon size={20} aria-hidden="true" />
                <strong>{t[mode]}</strong>
                <span>{t[`${mode}Hint`]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {state.status && (
        <p
          className={
            state.status === "saved" ? "notice" : "notice notice-error"
          }
          role={state.status === "saved" ? "status" : "alert"}
        >
          {t[state.status]}
        </p>
      )}
      <button
        className="button button-primary"
        type="submit"
        disabled={pending}
      >
        {pending ? t.saving : t.save}
      </button>
    </form>
  );
}
