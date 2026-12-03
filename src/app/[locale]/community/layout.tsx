import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { communityAccess } from "@/domains/community/server/access";
import { communityCopy } from "@/domains/community/ui/copy";
import { CommunityFeedback } from "@/domains/community/ui/mutations";
import "@/domains/community/ui/community.css";
export default async function CommunityLayout({
  params,
  children,
}: {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const access = await communityAccess(locale),
    t = communityCopy(locale);
  if (!access)
    return (
      <main id="content" className="shell community-shell">
        <section className="community-empty">
          <p className="community-eyebrow">{t.closedBadge}</p>
          <h1>{t.closedTitle}</h1>
          <p>{t.closed}</p>
          <Link className="button button-primary" href={`/${locale}/account`}>
            {t.account}
          </Link>
        </section>
      </main>
    );
  return (
    <div className="shell community-shell">
      <div className="community-topline">
        <nav aria-label={t.eyebrow}>
          <Link href={`/${locale}/community`}>{t.discover}</Link>
          <Link href={`/${locale}/community/library`}>{t.library}</Link>
          <Link href={`/${locale}/community/settings`}>{t.settings}</Link>
        </nav>
        <span className="community-test-badge">{t.closedBadge}</span>
      </div>
      <CommunityFeedback>{children}</CommunityFeedback>
    </div>
  );
}
