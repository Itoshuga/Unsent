"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import { locales, localeNames, type Locale } from "@/i18n/locales";

export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const pathname = usePathname();
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (details.current && !details.current.contains(event.target as Node))
        details.current.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  return (
    <details
      name="site-navigation"
      ref={details}
      className="language-switcher"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label={`${label} : ${localeNames[locale]}`}>
        <Globe className="language-globe" size={16} aria-hidden="true" />
        <span>{locale.toUpperCase()}</span>
        <ChevronDown size={12} aria-hidden="true" />
      </summary>
      <nav className="language-options" aria-label={label}>
        {locales.map((language) => {
          const target = pathname.replace(/^\/(fr|en)(?=\/|$)/, `/${language}`);
          return (
            <a
              key={language}
              href={target}
              hrefLang={language}
              lang={language}
              aria-current={language === locale ? "true" : undefined}
              onClick={(event) => {
                // A new document updates the root language for assistive tools.
                event.currentTarget.href =
                  target + window.location.search + window.location.hash;
                if (details.current) details.current.open = false;
              }}
            >
              <span className="language-option-code" aria-hidden="true">
                {language.toUpperCase()}
              </span>
              <span>{localeNames[language]}</span>
              {language === locale && <Check size={14} aria-hidden="true" />}
            </a>
          );
        })}
      </nav>
    </details>
  );
}
