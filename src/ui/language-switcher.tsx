"use client";

import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/locales";

export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const pathname = usePathname();
  const other = locale === "fr" ? "en" : "fr";
  const target = pathname.replace(/^\/(fr|en)(?=\/|$)/, `/${other}`);
  // A new document updates the language of the root layout for assistive tools.
  return (
    <nav aria-label={label} className="language-switcher">
      <span aria-current="true">{locale.toUpperCase()}</span>
      <span aria-hidden="true">/</span>
      <a href={target} hrefLang={other} lang={other}>
        {other.toUpperCase()}
      </a>
    </nav>
  );
}
