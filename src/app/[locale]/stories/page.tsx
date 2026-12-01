import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import {
  createStoryRepository,
  cursorSchema,
} from "@/infrastructure/supabase/story-repository";
import { storyCopy } from "@/domains/stories/ui/copy";
import { MutationForm } from "@/domains/stories/ui/mutation-form";
import {
  createStoryAction,
  deleteStoryAction,
} from "@/domains/stories/actions";

export default async function StoriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ before?: string; id?: string; notice?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = storyCopy(locale);
  const client = await createServerSupabase();
  if (!client) redirect(`/${locale}/sign-in`);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) redirect(`/${locale}/sign-in`);
  const query = await searchParams;
  const cursor = cursorSchema.safeParse({
    updatedAt: query.before,
    id: query.id,
  });
  const page = await createStoryRepository(client).list(
    cursor.success ? cursor.data : undefined,
  );
  return (
    <main id="content" className="shell author-library">
      <div className="page-heading">
        <p className="eyebrow">{t.draft}</p>
        <h1>{t.title}</h1>
        <p className="muted">{t.intro}</p>
      </div>
      {query.notice === "cleanup" && (
        <p className="notice" role="status">
          {t.deleting}
        </p>
      )}
      {!page.stories.length && (
        <div className="library-empty">
          <h2>{t.empty}</h2>
          <p>{t.emptyText}</p>
        </div>
      )}
      <ul className="story-list">
        {page.stories.map((story) => (
          <li key={story.id}>
            <div>
              <h2>{story.title}</h2>
              <p className="field-hint">
                {story.language} · {story.chapterCount} {t.chaptersCount} ·{" "}
                {t.updated}{" "}
                {new Intl.DateTimeFormat(locale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(story.updatedAt))}
              </p>
            </div>
            {story.state === "active" ? (
              <Link
                className="button button-secondary"
                href={`/${locale}/stories/${story.id}`}
              >
                {t.open}
              </Link>
            ) : (
              <details>
                <summary>{t.deleting}</summary>
                <MutationForm
                  locale={locale}
                  fields={[
                    {
                      name: "confirm",
                      type: "checkbox",
                      label: t.confirm,
                      required: true,
                    },
                  ]}
                  action={deleteStoryAction.bind(
                    null,
                    locale,
                    story.id,
                    story.revision,
                    randomUUID(),
                  )}
                  label={t.deleting}
                  danger
                />
              </details>
            )}
          </li>
        ))}
      </ul>
      {page.next && (
        <Link
          className="button button-secondary"
          href={`/${locale}/stories?before=${encodeURIComponent(page.next.updatedAt)}&id=${page.next.id}`}
        >
          {t.more}
        </Link>
      )}
      <section className="author-section create-story" id="new-story">
        <h2>{t.newStory}</h2>
        <MutationForm
          locale={locale}
          action={createStoryAction.bind(
            null,
            locale,
            randomUUID(),
            randomUUID(),
          )}
          label={t.newStory}
          fields={[
            {
              name: "title",
              label: t.titleField,
              required: true,
              maxLength: 200,
            },
            {
              name: "language",
              label: t.language,
              value: locale,
              required: true,
              maxLength: 64,
            },
            {
              name: "playerName",
              label: t.playerName,
              value: t.player,
              required: true,
              maxLength: 80,
            },
            {
              name: "chapterTitle",
              label: t.chapterTitle,
              value: t.chapter,
              required: true,
              maxLength: 200,
            },
            {
              name: "sceneTitle",
              label: t.sceneTitle,
              value: t.scene,
              required: true,
              maxLength: 200,
            },
          ]}
        />
      </section>
    </main>
  );
}
