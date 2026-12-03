"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { createPreferencesRepository } from "@/infrastructure/indexed-db/preferences-repository";
import { Button } from "@/ui/button";
import { defaultPreferences, type Preferences } from "./model/preferences";
import {
  applyPreferences,
  readBrowserPreferences,
  headerThemeChange,
  type HeaderThemeChange,
} from "./browser-preferences";

const themeIcons = { light: Sun, dark: Moon, system: Monitor };

export function PreferencesForm({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const [value, setValue] = useState<Preferences>(defaultPreferences);
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "saved" | "unavailable" | "conflict"
  >("idle");

  useEffect(() => {
    let active = true;
    createPreferencesRepository()
      .load()
      .then((record) => {
        if (!active) return;
        const saved = record?.value ?? readBrowserPreferences();
        setValue(saved);
        setRevision(record?.revision ?? 0);
        applyPreferences(saved);
        setReady(true);
      })
      .catch(() => {
        if (active) setStatus("unavailable");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function syncHeaderTheme(event: Event) {
      const {
        theme,
        previousRevision,
        revision: nextRevision,
      } = (event as CustomEvent<HeaderThemeChange>).detail;
      if (previousRevision !== revision) {
        setStatus("conflict");
        return;
      }
      setValue((draft) => ({ ...draft, theme }));
      setRevision(nextRevision);
      setStatus("idle");
    }
    window.addEventListener(headerThemeChange, syncHeaderTheme);
    return () => window.removeEventListener(headerThemeChange, syncHeaderTheme);
  }, [revision]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus("idle");
    try {
      const result = await createPreferencesRepository().save(value, revision);
      if (result.status === "conflict") setStatus("conflict");
      else {
        setRevision(result.record.revision);
        applyPreferences(result.record.value);
        setStatus("saved");
      }
    } catch {
      setStatus("unavailable");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className="device-settings"
      aria-busy={(!ready && status !== "unavailable") || saving}
    >
      {!ready && status !== "unavailable" && (
        <p role="status">{t.preferences.loading}</p>
      )}
      <fieldset disabled={!ready || saving}>
        <legend>{t.preferences.appearance}</legend>
        <div className="theme-options">
          {(["light", "dark", "system"] as const).map((theme) => {
            const Icon = themeIcons[theme];
            return (
              <label className="theme-option" key={theme}>
                <span
                  className={`theme-preview theme-preview-${theme}`}
                  aria-hidden="true"
                >
                  <i />
                  <i />
                  <i />
                </span>
                <span className="theme-option-caption">
                  <Icon size={16} aria-hidden="true" />
                  {t.preferences[theme]}
                </span>
                <input
                  type="radio"
                  name="theme"
                  value={theme}
                  checked={value.theme === theme}
                  onChange={() => {
                    setValue({ ...value, theme });
                    if (status === "saved") setStatus("idle");
                  }}
                />
              </label>
            );
          })}
        </div>
      </fieldset>
      <label className="motion-setting">
        <span>
          <strong id="personal-motion-label">{t.preferences.motion}</strong>
          <span className="field-hint" id="motion-hint">
            {t.preferences.motionHelp}
          </span>
        </span>
        <input
          aria-labelledby="personal-motion-label"
          type="checkbox"
          checked={value.reduceMotion}
          disabled={!ready || saving}
          onChange={(event) => {
            setValue({ ...value, reduceMotion: event.target.checked });
            if (status === "saved") setStatus("idle");
          }}
          aria-describedby="motion-hint"
        />
      </label>
      {status === "saved" && (
        <p role="status" className="notice">
          {t.preferences.saved}
        </p>
      )}
      {(status === "unavailable" || status === "conflict") && (
        <p role="alert" className="notice notice-error">
          {t.preferences[status]}
        </p>
      )}
      <Button
        type="submit"
        disabled={!ready || saving || status === "conflict"}
      >
        {saving ? t.common.saving : t.common.save}
      </Button>
    </form>
  );
}
