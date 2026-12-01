"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { createPreferencesRepository } from "@/infrastructure/indexed-db/preferences-repository";
import { Button } from "@/ui/button";
import { defaultPreferences, type Preferences } from "./model/preferences";

function applyPreferences(value: Preferences) {
  document.documentElement.dataset.theme = value.theme;
  document.documentElement.dataset.reduceMotion = String(value.reduceMotion);
  const suffix = `; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  document.cookie = `unsent-theme=${value.theme}${suffix}`;
  document.cookie = `unsent-motion=${value.reduceMotion ? "reduced" : "standard"}${suffix}`;
}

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
        const saved = record?.value ?? defaultPreferences;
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
      className="form-stack"
      aria-busy={(!ready && status !== "unavailable") || saving}
    >
      {!ready && status !== "unavailable" && (
        <p role="status">{t.preferences.loading}</p>
      )}
      <fieldset disabled={!ready || saving}>
        <legend>{t.preferences.appearance}</legend>
        {(["system", "light", "dark"] as const).map((theme) => (
          <label className="option" key={theme}>
            <input
              type="radio"
              name="theme"
              value={theme}
              checked={value.theme === theme}
              onChange={() => setValue({ ...value, theme })}
            />
            {t.preferences[theme]}
          </label>
        ))}
      </fieldset>
      <div>
        <label className="option">
          <input
            type="checkbox"
            checked={value.reduceMotion}
            disabled={!ready || saving}
            onChange={(event) =>
              setValue({ ...value, reduceMotion: event.target.checked })
            }
            aria-describedby="motion-hint"
          />
          {t.preferences.motion}
        </label>
        <p className="field-hint" id="motion-hint">
          {t.preferences.motionHelp}
        </p>
      </div>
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
