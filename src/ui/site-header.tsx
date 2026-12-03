import Link from "next/link";
import { cookies } from "next/headers";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { LanguageSwitcher } from "./language-switcher";
import { BrandMark } from "./brand-mark";
import { AccountMenu } from "./account-menu";
import { SiteMenu } from "./site-menu";
import { getCurrentUser } from "@/domains/identity/current-user";
import { getAccountProfile } from "@/domains/profiles/current-profile";
import { homeCopy } from "@/domains/home/copy";
import { ThemeToggle } from "@/domains/preferences/theme-toggle";
export async function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDictionary(locale),
    home = homeCopy(locale),
    user = await getCurrentUser();
  const profile = user ? await getAccountProfile(user.id) : null;
  const theme = (await cookies()).get("unsent-theme")?.value;
  const initialTheme = theme === "light" || theme === "dark" ? theme : "system";
  const links = user
    ? [
        {
          href: `/${locale}/community`,
          label: locale === "fr" ? "Découvrir" : "Discover",
        },
        {
          href: `/${locale}/community/library`,
          label: locale === "fr" ? "Bibliothèque" : "Library",
        },
        {
          href: `/${locale}/stories`,
          label: locale === "fr" ? "Créer" : "Create",
        },
      ]
    : [
        { href: `/${locale}#univers`, label: home.conceptLink },
        { href: `/${locale}#studio`, label: home.studioLink },
        { href: `/${locale}#projet`, label: home.projectLink },
      ];
  return (
    <header className="site-header" id="page-top" tabIndex={-1}>
      <div className="site-header-inner">
        <Link
          href={`/${locale}`}
          className="wordmark"
          aria-label={`Unsent · ${t.common.home}`}
        >
          <BrandMark className="brand-mark" />
          <span>unsent</span>
        </Link>
        <nav className="header-primary-navigation" aria-label={home.navigation}>
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
          {user && (
            <Link href={`/${locale}/progression`}>
              {locale === "fr" ? "Mes parties" : "My games"}
            </Link>
          )}
        </nav>
        <div className="header-actions">
          <LanguageSwitcher locale={locale} label={t.common.language} />
          <ThemeToggle locale={locale} initialTheme={initialTheme} />
          {user ? (
            <AccountMenu
              locale={locale}
              name={
                profile?.handle
                  ? `@${profile.handle}`
                  : (profile?.displayName ?? t.common.account)
              }
            />
          ) : (
            <Link className="header-account" href={`/${locale}/sign-in`}>
              {home.signIn}
            </Link>
          )}
          <SiteMenu label={home.menuTitle}>
            <nav aria-label={home.navigation}>
              {links.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
              {user && (
                <Link href={`/${locale}/progression`}>
                  {locale === "fr" ? "Mes parties" : "My games"}
                </Link>
              )}
              {!user && (
                <Link href={`/${locale}/preferences`}>
                  {t.common.preferences}
                </Link>
              )}
            </nav>
          </SiteMenu>
        </div>
      </div>
    </header>
  );
}
