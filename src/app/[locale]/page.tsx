import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { getCurrentUser } from "@/domains/identity/current-user";
import { homeCopy } from "@/domains/home/copy";
import { BrandMark } from "@/ui/brand-mark";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = homeCopy(locale);
  const user = await getCurrentUser();
  return (
    <main id="content" className="landing">
      <section className="landing-hero shell" aria-labelledby="home-title">
        <div className="landing-copy">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1 id="home-title">
            {t.title} <em>{t.titleAccent}</em>
          </h1>
          <p className="landing-intro">{t.intro}</p>
          <p className="landing-description">{t.description}</p>
          {user && <p className="welcome-note">{t.return}</p>}
          <div className="actions">
            <Link
              className="button button-primary"
              href={`/${locale}/${user ? "account" : "sign-up"}`}
            >
              {user ? t.continue : t.create}
            </Link>
            <Link
              className="landing-text-link"
              href={user ? `/${locale}/preferences` : "#univers"}
            >
              {user ? t.preferences : t.discover}
            </Link>
          </div>
          <p className="landing-development">{t.development}</p>
        </div>
        <figure className="fiction-art">
          <div className="fiction-stage" aria-hidden="true">
            <span className="fiction-brand">unsent</span>
            <BrandMark className="fiction-emblem" />
            <span className="fiction-message">{t.message}</span>
            <span className="fiction-reply">{t.reply}</span>
          </div>
          <figcaption>
            <span>{t.fragment}</span>
            <p>{t.caption}</p>
          </figcaption>
        </figure>
      </section>
      <section
        id="univers"
        className="landing-world"
        aria-labelledby="world-title"
      >
        <div className="shell world-layout">
          <h2 id="world-title">{t.concept}</h2>
          <div className="world-description">
            <p className="world-lead">{t.conceptIntro}</p>
            <p>{t.conceptText}</p>
          </div>
          <div className="world-pillars">
            <article>
              <h3>{t.playTitle}</h3>
              <p>{t.playText}</p>
            </article>
            <article>
              <h3>{t.writeTitle}</h3>
              <p>{t.writeText}</p>
            </article>
          </div>
        </div>
      </section>
      <section
        className="shell landing-invitation"
        aria-labelledby="invitation-title"
      >
        <div>
          <p className="eyebrow">{t.development}</p>
          <h2 id="invitation-title">{t.statusTitle}</h2>
          <p>{user ? t.statusConnected : t.statusText}</p>
        </div>
        <Link
          className="button button-primary"
          href={`/${locale}/${user ? "account" : "sign-up"}`}
        >
          {user ? t.continue : t.create}
        </Link>
      </section>
    </main>
  );
}
