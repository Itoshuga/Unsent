import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, defaultLocale } from "@/i18n/locales";
import { SiteHeader } from "@/ui/site-header";
import { AppChrome } from "@/ui/app-chrome";
import { homeCopy } from "@/domains/home/copy";
import "./globals.css";
import "@/domains/home/home.css";
import "@/domains/player/ui/player.css";
import "@/domains/studio/ui/studio.css";

export const metadata: Metadata = {
  title: { default: "Unsent", template: "%s · Unsent" },
  robots: { index: false, follow: false },
  icons: { icon: "/brand/favicon.svg" },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const studio = requestHeaders.get("x-unsent-studio") === "1";
  const candidate = requestHeaders.get("x-unsent-locale");
  const locale = isLocale(candidate) ? candidate : defaultLocale;
  const t = getDictionary(locale);
  const cookieStore = await cookies();
  const theme = cookieStore.get("unsent-theme")?.value;
  const safeTheme = theme === "dark" || theme === "light" ? theme : "system";
  return (
    <html
      lang={locale}
      data-theme={safeTheme}
      data-reduce-motion={
        cookieStore.get("unsent-motion")?.value === "reduced" ? "true" : "false"
      }
    >
      <body className={studio ? "studio-body" : undefined}>
        <a className="skip-link" href="#content">
          {t.common.skip}
        </a>
        <AppChrome
          header={<SiteHeader locale={locale} />}
          footer={
            <footer className="page-footer shell">
              <span>Unsent · {t.common.workingTitle}</span>
              <span>{homeCopy(locale).footer}</span>
            </footer>
          }
        >
          {children}
        </AppChrome>
      </body>
    </html>
  );
}
