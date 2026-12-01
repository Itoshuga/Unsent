import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { LanguageSwitcher } from "./language-switcher";
import { BrandMark } from "./brand-mark";
import { getCurrentUser } from "@/domains/identity/current-user";
import { storyCopy } from "@/domains/stories/ui/copy";
import { homeCopy } from "@/domains/home/copy";

export async function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const home = homeCopy(locale);
  const user = await getCurrentUser();
  return (
    <header className={`site-header shell${user ? " signed-in" : ""}`}>
      <Link
        href={`/${locale}`}
        className="wordmark"
        aria-label={`Unsent · ${t.common.home}`}
      >
        <BrandMark className="brand-mark" />
        <span>unsent</span>
      </Link>
      <nav className="header-navigation" aria-label={home.navigation}>
        <Link className="header-concept" href={`/${locale}#univers`}>
          {home.conceptLink}
        </Link>
        {user && (
          <Link className="header-stories" href={`/${locale}/stories`}>
            {storyCopy(locale).title}
          </Link>
        )}
        <LanguageSwitcher locale={locale} label={t.common.language} />
        <Link
          href={`/${locale}/preferences`}
          className="icon-button"
          aria-label={t.common.preferences}
        >
          <SlidersHorizontal size={20} aria-hidden="true" />
        </Link>
        <Link
          className="header-account"
          href={`/${locale}/${user ? "account" : "sign-in"}`}
        >
          {user ? home.enter : home.signIn}
        </Link>
      </nav>
    </header>
  );
}
