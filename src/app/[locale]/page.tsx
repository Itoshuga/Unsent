import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/locales";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  return (
    <main id="content" className="shell hero">
      <section>
        <p className="eyebrow">{t.home.eyebrow}</p>
        <h1>{t.home.title}</h1>
        <p className="hero-intro">{t.home.intro}</p>
        <p className="muted hero-description">{t.home.description}</p>
        <div className="actions">
          <Link className="button button-primary" href={`/${locale}/sign-up`}>
            {t.home.create}
          </Link>
          <Link className="button button-secondary" href={`/${locale}/sign-in`}>
            {t.home.signIn}
          </Link>
        </div>
        <p className="small-note">{t.home.note}</p>
      </section>
      <aside className="editorial-note">
        <h2>{t.home.asideTitle}</h2>
        <p>{t.home.asideText}</p>
        <footer className="muted">{t.home.asideFooter}</footer>
      </aside>
    </main>
  );
}
