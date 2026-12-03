import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { communityAccess } from "@/domains/community/server/access";
import { manage, type Search } from "@/domains/community/server/queries";
import { communityCopy } from "@/domains/community/ui/copy";
import { CommunityProfileForm } from "@/domains/community/ui/profile-form";
import { ListingForm } from "@/domains/community/ui/listing-form";
export default async function CommunitySettings({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Search>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const access = await communityAccess(locale);
  if (!access) return null;
  const data = await manage(access.user.id),
    query = await searchParams,
    t = communityCopy(locale),
    stories = [
      ...new Map([
        ...data.releases.map((r) => [r.story_id, r.metadata.title] as const),
        ...data.listings.map((l) => [l.story_id, l.metadata.title] as const),
      ]).entries(),
    ],
    storyId =
      stories.find(([id]) => id === query.story)?.[0] ?? stories[0]?.[0];
  return (
    <main id="content">
      <header className="community-page-heading">
        <p className="community-eyebrow">{t.eyebrow}</p>
        <h1>{t.settings}</h1>
      </header>
      <div className="community-settings-grid">
        <CommunityProfileForm profile={data.profile} locale={locale} />
        <section className="community-panel">
          <h2>{t.publications}</h2>
          <p>{t.publicationIntro}</p>
          {!storyId ? (
            <>
              <p>{t.noReleases}</p>
              <Link className="button button-quiet" href={`/${locale}/stories`}>
                {t.myStories}
              </Link>
            </>
          ) : (
            <>
              <nav className="community-project-list" aria-label={t.story}>
                {stories.map(([id, title]) => (
                  <Link
                    key={id}
                    href={`/${locale}/community/settings?story=${id}`}
                    aria-current={id === storyId ? "page" : undefined}
                  >
                    {title}
                  </Link>
                ))}
              </nav>
              <ListingForm
                key={storyId}
                data={data}
                storyId={storyId}
                locale={locale}
              />
            </>
          )}
          {data.releases.length >= 100 && (
            <p className="muted">{t.releaseLimit}</p>
          )}
        </section>
      </div>
    </main>
  );
}
