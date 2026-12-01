import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { LanguageSwitcher } from "./language-switcher";

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <header className="site-header shell">
      <Link
        href={`/${locale}`}
        className="wordmark"
        aria-label={`Unsent · ${t.common.home}`}
      >
        <span className="brand-mark" aria-hidden="true">
          u<span>·</span>
        </span>
        <span>
          unsent<span className="wordmark-dot">.</span>
        </span>
      </Link>
      <div className="flex items-center gap-6">
        <LanguageSwitcher locale={locale} label={t.common.language} />
        <Link
          href={`/${locale}/preferences`}
          className="icon-button"
          aria-label={t.common.preferences}
        >
          <SlidersHorizontal size={20} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
