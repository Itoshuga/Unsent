import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { communityAccess } from "@/domains/community/server/access";
import {
  library,
  nextLink,
  type Search,
} from "@/domains/community/server/queries";
import { communityCopy } from "@/domains/community/ui/copy";
import { Cover, EmptyCommunity } from "@/domains/community/ui/elements";
import { LibraryActions } from "@/domains/community/ui/story-actions";
import { communityFailure } from "@/domains/community/server/repository";
export default async function CommunityLibrary({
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
  const t = communityCopy(locale),
    query = await searchParams;
  const result = await library(access.user.id, query)
    .then((data) => ({ data, error: null }))
    .catch((error) => {
      if (communityFailure(error).code === "invalid")
        return { data: null, error: t.invalidSearch };
      throw error;
    });
  return (
    <main id="content">
      <header className="community-hero">
        <p className="community-eyebrow">{t.library}</p>
        <h1>{t.libraryTitle}</h1>
        <p>{t.libraryIntro}</p>
        <Link href={`/${locale}/progression`}>
          {locale === "fr"
            ? "Copies locales et exports de parties"
            : "Local copies and game exports"}
        </Link>
      </header>
      <nav className="community-library-tabs" aria-label={t.library}>
        {(
          [
            ["recent", t.recent],
            ["playing", t.playing],
            ["completed", t.finished],
            ["favorites", t.favoritesFilter],
            ["later", t.laterFilter],
          ] as const
        ).map(([id, label]) => (
          <Link
            key={id}
            href={`/${locale}/community/library?filter=${id}`}
            aria-current={result.data?.filter === id ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {!result.data ? (
        <EmptyCommunity title={result.error!} body={t.noResultsBody}>
          <Link href={`/${locale}/community/library`}>{t.reset}</Link>
        </EmptyCommunity>
      ) : !result.data.items.length ? (
        <EmptyCommunity
          title={
            result.data.filter === "recent" ? t.emptyLibrary : t.emptyShelf
          }
          body={
            result.data.filter === "recent"
              ? t.emptyLibraryBody
              : t.emptyShelfBody
          }
        >
          <Link className="button button-primary" href={`/${locale}/community`}>
            {t.discover}
          </Link>
        </EmptyCommunity>
      ) : (
        <div className="community-library-list">
          {result.data.items.map((row) => (
            <article key={row.storyId} className="community-library-row">
              {row.metadata && row.releaseId && (
                <Cover
                  card={{ metadata: row.metadata, releaseId: row.releaseId }}
                  locale={locale}
                />
              )}
              <div className="community-library-copy">
                <h2>{row.metadata?.title ?? t.unavailable}</h2>
                {row.runId && (
                  <p>
                    {row.status === "completed"
                      ? t.finishedStatus
                      : row.status === "awaiting-content"
                        ? t.waiting
                        : t.playingStatus}
                  </p>
                )}
                {row.newChapters && (
                  <p className="community-update-badge">{t.newChapters}</p>
                )}
                <LibraryActions row={row} locale={locale} />
              </div>
              {row.metadata && row.releaseId && (
                <Link
                  className="button button-primary"
                  href={`/${locale}/releases/${row.releaseId}${row.runId ? `?run=${row.runId}` : ""}`}
                >
                  {row.runId ? t.resume : t.play}
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
      {result.data?.after && (
        <div className="community-pagination">
          <Link
            className="button button-quiet"
            href={nextLink(
              `/${locale}/community/library`,
              query,
              result.data.after,
            )}
          >
            {t.next}
          </Link>
        </div>
      )}
    </main>
  );
}
