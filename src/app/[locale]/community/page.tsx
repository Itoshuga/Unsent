import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { communityAccess } from "@/domains/community/server/access";
import {
  browse,
  nextLink,
  type Search,
} from "@/domains/community/server/queries";
import { communityCopy } from "@/domains/community/ui/copy";
import { StoryGrid, EmptyCommunity } from "@/domains/community/ui/elements";
import { CatalogSort } from "@/domains/community/ui/catalog-sort";
import { CatalogFilters } from "@/domains/community/ui/catalog-filters";
import { communityFailure } from "@/domains/community/server/repository";
export default async function CommunityPage({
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
  const result = await browse(access.user.id, query)
    .then((data) => ({ data, error: null }))
    .catch((error) => {
      if (communityFailure(error).code === "invalid")
        return { data: null, error: t.invalidSearch };
      throw error;
    });
  return (
    <main id="content">
      <header className="community-hero">
        <p className="community-eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </header>
      {!result.data ? (
        <EmptyCommunity title={result.error!} body={t.noResultsBody}>
          <Link href={`/${locale}/community`}>{t.reset}</Link>
        </EmptyCommunity>
      ) : (
        <>
          <CatalogFilters
            input={result.data.input}
            genres={result.data.genres}
            tags={result.data.tags}
            languages={result.data.languages}
            locale={locale}
          />
          <CatalogSort input={result.data.input} locale={locale} />
          {result.data.featured.length > 0 &&
            ![
              "q",
              "genre",
              "tag",
              "language",
              "age",
              "completion",
              "after",
            ].some((key) => query[key]) && (
              <section className="community-featured">
                <h2>{t.featured}</h2>
                <StoryGrid cards={result.data.featured} locale={locale} />
              </section>
            )}
          {result.data.items.length ? (
            <StoryGrid cards={result.data.items} locale={locale} />
          ) : (
            <EmptyCommunity
              title={Object.values(query).some(Boolean) ? t.noResults : t.empty}
              body={
                Object.values(query).some(Boolean)
                  ? t.noResultsBody
                  : t.emptyBody
              }
            >
              <Link href={`/${locale}/community/settings`}>
                {t.publications}
              </Link>
            </EmptyCommunity>
          )}
          {result.data.after && (
            <div className="community-pagination">
              <Link
                className="button button-quiet"
                href={nextLink(
                  `/${locale}/community`,
                  query,
                  result.data.after,
                )}
              >
                {t.next}
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  );
}
