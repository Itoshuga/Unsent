import Link from "next/link";
import { notFound } from "next/navigation";
import {
  MessageSquare,
  GitBranch,
  Bookmark,
  PenLine,
  Network,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { isLocale } from "@/i18n/locales";
import { getCurrentUser } from "@/domains/identity/current-user";
import { homeCopy } from "@/domains/home/copy";
import { HomeHero } from "@/domains/home/hero";
import {
  PhoneIllustration,
  StudioIllustration,
} from "@/domains/home/feature-illustrations";
export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = homeCopy(locale),
    user = await getCurrentUser();
  return (
    <main id="content" className="home-page">
      <HomeHero locale={locale} connected={!!user} />
      <section
        id="univers"
        className="home-concept home-shell"
        aria-labelledby="world-title"
      >
        <p className="home-eyebrow">{t.conceptEyebrow}</p>
        <h2 id="world-title">{t.concept}</h2>
        <p>{t.conceptIntro}</p>
      </section>
      <section className="home-feature home-shell" aria-labelledby="play-title">
        <PhoneIllustration t={t} />
        <div className="home-feature-copy">
          <p className="home-eyebrow">{t.playEyebrow}</p>
          <h2 id="play-title">{t.playTitle}</h2>
          <p>{t.playText}</p>
          <ul>
            {[
              { Icon: MessageSquare, text: t.playFeature1 },
              { Icon: GitBranch, text: t.playFeature2 },
              { Icon: Bookmark, text: t.playFeature3 },
            ].map(({ Icon, text }) => (
              <li key={text}>
                <Icon size={20} aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section
        id="studio"
        className="home-studio-section"
        aria-labelledby="write-title"
      >
        <div className="home-feature home-feature-reverse home-shell">
          <div className="home-feature-copy">
            <p className="home-eyebrow">{t.writeEyebrow}</p>
            <h2 id="write-title">{t.writeTitle}</h2>
            <p>{t.writeText}</p>
            <ul>
              {[
                { Icon: PenLine, text: t.writeFeature1 },
                { Icon: Network, text: t.writeFeature2 },
                { Icon: Smartphone, text: t.writeFeature3 },
              ].map(({ Icon, text }) => (
                <li key={text}>
                  <Icon size={20} aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <StudioIllustration t={t} />
        </div>
      </section>
      <section
        className="home-journey home-shell"
        aria-labelledby="journey-title"
      >
        <div className="home-section-heading">
          <p className="home-eyebrow">{t.journeyEyebrow}</p>
          <h2 id="journey-title">{t.journeyTitle}</h2>
        </div>
        <div className="home-journey-steps">
          {[
            { Icon: Sparkles, title: t.journey1Title, text: t.journey1Text },
            { Icon: GitBranch, title: t.journey2Title, text: t.journey2Text },
            { Icon: Smartphone, title: t.journey3Title, text: t.journey3Text },
          ].map(({ Icon, title, text }) => (
            <article key={title}>
              <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section
        id="projet"
        className="home-invitation"
        aria-labelledby="invitation-title"
      >
        <div className="home-shell">
          <p className="home-eyebrow">{t.projectEyebrow}</p>
          <h2 id="invitation-title">{t.projectTitle}</h2>
          <p>{user ? t.projectConnected : t.projectText}</p>
          <Link
            className="home-button home-button-lime"
            href={`/${locale}/${user ? "stories#new-story" : "sign-up"}`}
          >
            {user ? t.projectActionConnected : t.projectAction}
          </Link>
          <span className="home-invitation-note">{t.projectNote}</span>
        </div>
      </section>
    </main>
  );
}
