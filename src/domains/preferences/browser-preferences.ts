import { defaultPreferences, type Preferences } from "./model/preferences";

export const headerThemeChange = "unsent:header-theme";
export type HeaderThemeChange = {
  theme: Preferences["theme"];
  previousRevision: number;
  revision: number;
};

export function readBrowserPreferences(): Preferences {
  const { theme, reduceMotion } = document.documentElement.dataset;
  return {
    theme:
      theme === "light" || theme === "dark" ? theme : defaultPreferences.theme,
    reduceMotion: reduceMotion === "true",
  };
}

export function applyPreferences(value: Preferences) {
  document.documentElement.dataset.theme = value.theme;
  document.documentElement.dataset.reduceMotion = String(value.reduceMotion);
  const suffix = `; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  document.cookie = `unsent-theme=${value.theme}${suffix}`;
  document.cookie = `unsent-motion=${value.reduceMotion ? "reduced" : "standard"}${suffix}`;
}
