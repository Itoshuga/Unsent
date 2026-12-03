import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { isLocale } from "@/i18n/locales";
import { communityAccess } from "@/domains/community/server/access";
import { detail } from "@/domains/community/server/queries";
import { communityCopy } from "@/domains/community/ui/copy";
import { Cover, StoryStats } from "@/domains/community/ui/elements";
import { StoryActions } from "@/domains/community/ui/story-actions";
export default async function CommunityStoryPage({
  params,
}: {
  params: Promise<{ locale: string; storyId: string }>;
}) {
  const { locale, storyId } = await params;
  if (!isLocale(locale) || !z.uuid().safeParse(storyId).success) notFound();
  const access = await communityAccess(locale);
  if (!access) return null;
  const data = await detail(access.user.id, storyId);
  if (!data) notFound();
  const t = communityCopy(locale),
    c = data.card,
    start = `/${locale}/releases/${c.releaseId}`,
    resume = data.resume
      ? `/${locale}/releases/${data.resume.releaseId}?run=${data.resume.runId}`
      : null;
  return (
    <main id="content" className="community-story-page">
      <Link className="community-back" href={`/${locale}/community`}>
        {t.back}
      </Link>
      <div className="community-story-lead">
        <Cover card={c} locale={locale} large />
        <div className="community-story-heading">
          <p className="community-eyebrow">
            {c.metadata.genres.join(" · ") || t.stories}
          </p>
          <h1>{c.metadata.title}</h1>
          <p className="community-story-synopsis">{c.metadata.synopsis}</p>
          <Link
            className="community-author"
            href={`/${locale}/community/creators/${c.handle}`}
          >
            {t.by} {c.displayName}
          </Link>
          <StoryStats card={c} locale={locale} />
          <div className="community-story-labels">
            <span>{c.metadata.language.toUpperCase()}</span>
            <span>
              {c.metadata.ageRating === "all"
                ? t.allAges
                : `${c.metadata.ageRating}+`}
            </span>
            <span>
              {c.chapterCount}{" "}
              {c.chapterCount === 1 ? t.oneChapter : t.chapters}
            </span>
            <span>
              {c.completion === "completed" ? t.completed : t.ongoing}
            </span>
          </div>
          {c.durationMinutes !== null && (
            <p className="muted">
              {t.estimated} : {c.durationMinutes} {t.minutes}
            </p>
          )}
          <div className="community-actions">
            <Link className="button button-primary" href={resume ?? start}>
              {resume ? t.resume : t.play}
            </Link>
            {resume && (
              <Link className="button button-quiet" href={start}>
                {t.fresh}
              </Link>
            )}
          </div>
          <StoryActions
            detail={data}
            ownerId={access.user.id}
            locale={locale}
          />
        </div>
      </div>
      <div className="community-story-body">
        <section>
          <h2>{t.description}</h2>
          <p className="community-long-copy">
            {c.metadata.description || c.metadata.synopsis}
          </p>
          {c.metadata.tags.length > 0 && (
            <div className="community-tags">
              {c.metadata.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/${locale}/community?tag=${encodeURIComponent(tag)}`}
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}
        </section>
        <aside className="community-content-note">
          <h2>{t.warnings}</h2>
          {c.metadata.contentWarnings.length ? (
            <ul>
              {c.metadata.contentWarnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ) : (
            <p>{t.noWarnings}</p>
          )}
        </aside>
      </div>
    </main>
  );
}
