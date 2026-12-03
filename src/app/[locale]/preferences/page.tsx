import { notFound } from "next/navigation";
import { Monitor, PanelsTopLeft } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/locales";
import { getCurrentUser } from "@/domains/identity/current-user";
import { PreferencesForm } from "@/domains/preferences/preferences-form";
import { StudioPreferencesForm } from "@/domains/preferences/studio-preferences-form";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { readEditorPlacement } from "@/domains/preferences/model/studio-preferences";
import "@/domains/preferences/personal-pages.css";

export default async function PreferencesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const user = await getCurrentUser();
  const studio = studioPreferencesCopy(locale);
  return (
    <main id="content" className="personal-page">
      <header className="personal-heading">
        <h1>{t.preferences.title}</h1>
      </header>
      <section className="settings-section">
        <div className="settings-intro">
          <Monitor aria-hidden="true" size={23} />
          <h2>{t.preferences.device}</h2>
          <p>{t.preferences.intro}</p>
        </div>
        <div className="personal-panel personal-panel-body">
          <PreferencesForm locale={locale} />
        </div>
      </section>
      {user && (
        <section id="studio-preferences" className="settings-section">
          <div className="settings-intro">
            <PanelsTopLeft aria-hidden="true" size={23} />
            <h2>{studio.account}</h2>
            <p>{studio.intro}</p>
          </div>
          <div className="personal-panel personal-panel-body">
            <StudioPreferencesForm
              locale={locale}
              value={readEditorPlacement(user.user_metadata)}
            />
          </div>
        </section>
      )}
    </main>
  );
}
