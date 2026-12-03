"use client";

import { useState, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { createPreferencesRepository } from "@/infrastructure/indexed-db/preferences-repository";
import {
  applyPreferences,
  readBrowserPreferences,
  headerThemeChange,
  type HeaderThemeChange,
} from "./browser-preferences";
import type { Preferences } from "./model/preferences";

type Theme = Preferences["theme"];
const nextTheme: Record<Theme, Theme> = {
  light: "dark",
  dark: "system",
  system: "light",
};
const icons = { light: Sun, dark: Moon, system: Monitor };

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}
const getTheme = () => readBrowserPreferences().theme;

export function ThemeToggle({
  locale,
  initialTheme,
}: {
  locale: Locale;
  initialTheme: Theme;
}) {
  const t = getDictionary(locale).preferences;
  const theme = useSyncExternalStore(subscribe, getTheme, () => initialTheme);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<"unavailable" | "conflict" | null>(null);
  const Icon = icons[theme];
  const label = `${t.theme}: ${t[theme]}. ${t.switchTheme}: ${t[nextTheme[theme]]}`;

  async function cycleTheme() {
    setSaving(true);
    setError(null);
    try {
      const repository = createPreferencesRepository();
      const record = await repository.load();
      const result = await repository.save(
        {
          ...(record?.value ?? readBrowserPreferences()),
          theme: nextTheme[theme],
        },
        record?.revision ?? 0,
      );
      if (result.status === "conflict") setError("conflict");
      else {
        applyPreferences(result.record.value);
        window.dispatchEvent(
          new CustomEvent<HeaderThemeChange>(headerThemeChange, {
            detail: {
              theme: result.record.value.theme,
              previousRevision: record?.revision ?? 0,
              revision: result.record.revision,
            },
          }),
        );
      }
    } catch {
      setError("unavailable");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="header-theme">
      <button
        className="header-theme-toggle"
        type="button"
        aria-label={label}
        title={label}
        disabled={saving}
        onClick={() => void cycleTheme()}
      >
        <Icon size={18} aria-hidden="true" />
      </button>
      {error && (
        <p className="header-preference-error" role="alert">
          {t[error]}
        </p>
      )}
    </div>
  );
}
