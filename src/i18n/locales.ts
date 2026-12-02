export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const localeNames: Record<Locale, string> = {
  fr: "Français",
  en: "English",
};
export const defaultLocale: Locale = "fr";

export function isLocale(value: unknown): value is Locale {
  return locales.some((locale) => locale === value);
}

export function localeFromPath(pathname: string): Locale {
  const candidate = pathname.split("/")[1];
  return isLocale(candidate) ? candidate : defaultLocale;
}
