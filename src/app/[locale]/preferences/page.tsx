import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/locales";
import { PreferencesForm } from "@/domains/preferences/preferences-form";

export default async function PreferencesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  return (
    <main id="content" className="shell settings">
      <div className="page-heading">
        <p className="eyebrow">{t.common.preferences}</p>
        <h1>{t.preferences.title}</h1>
        <p className="muted">{t.preferences.intro}</p>
      </div>
      <div className="form-panel">
        <PreferencesForm locale={locale} />
      </div>
    </main>
  );
}
