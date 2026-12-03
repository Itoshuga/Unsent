import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { communityAccess } from "@/domains/community/server/access";
import {
  creator,
  nextLink,
  type Search,
} from "@/domains/community/server/queries";
import { communityFailure } from "@/domains/community/server/repository";
import { communityCopy } from "@/domains/community/ui/copy";
import { StoryGrid, EmptyCommunity } from "@/domains/community/ui/elements";
export default async function CreatorPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; handle: string }>;
  searchParams: Promise<Search>;
}) {
  const { locale, handle } = await params;
  if (!isLocale(locale) || !/^[a-z][a-z0-9_]{2,29}$/.test(handle)) notFound();
  const access = await communityAccess(locale);
  if (!access) return null;
  const query = await searchParams,
    t = communityCopy(locale);
  let data: Awaited<ReturnType<typeof creator>>;
  try {
    data = await creator(access.user.id, handle, query);
  } catch (error) {
    if (communityFailure(error).code !== "invalid") throw error;
    return (
      <main id="content">
        <EmptyCommunity title={t.invalidSearch} body={t.noResultsBody}>
          <Link href={`/${locale}/community/creators/${handle}`}>
            {t.reset}
          </Link>
        </EmptyCommunity>
      </main>
    );
  }
  if (!data) notFound();
  return (
    <main id="content">
      <Link className="community-back" href={`/${locale}/community`}>
        {t.back}
      </Link>
      <header className="community-creator-heading">
        <div className="community-avatar" aria-hidden="true">
          {Array.from(data.profile.displayName)[0]}
        </div>
        <div>
          <p className="community-eyebrow">
            {t.creator} · @{data.profile.handle}
          </p>
          <h1>{data.profile.displayName}</h1>
          {data.profile.biography && (
            <p className="community-long-copy">{data.profile.biography}</p>
          )}
        </div>
      </header>
      <section>
        <h2 className="community-section-title">{t.creatorStories}</h2>
        {data.items.length ? (
          <StoryGrid cards={data.items} locale={locale} />
        ) : (
          <EmptyCommunity title={t.empty} body={t.emptyBody} />
        )}
      </section>
      {data.after && (
        <div className="community-pagination">
          <Link
            className="button button-quiet"
            href={nextLink(
              `/${locale}/community/creators/${handle}`,
              query,
              data.after,
            )}
          >
            {t.next}
          </Link>
        </div>
      )}
    </main>
  );
}
