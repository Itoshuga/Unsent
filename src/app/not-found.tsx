import Link from "next/link";
import { headers } from "next/headers";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, defaultLocale } from "@/i18n/locales";

export default async function NotFound() {
  const candidate = (await headers()).get("x-unsent-locale");
  const locale = isLocale(candidate) ? candidate : defaultLocale;
  const t = getDictionary(locale);
  return (
    <main id="content" className="shell settings">
      <div className="page-heading">
        <h1>{t.error.notFound}</h1>
        <p>{t.error.notFoundText}</p>
      </div>
      <Link className="button button-primary" href={`/${locale}`}>
        {t.common.back}
      </Link>
    </main>
  );
}
