import Link from "next/link";
import { z } from "zod";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import { storyCopy } from "@/domains/stories/ui/copy";
import {
  OverviewPanel,
  SettingsPanel,
} from "@/domains/stories/ui/overview-panel";
import { ChaptersPanel } from "@/domains/stories/ui/chapters-panel";
import {
  CharactersPanel,
  ConversationsPanel,
  VariablesPanel,
} from "@/domains/stories/ui/entities-panel";
import { AssetsPanel } from "@/domains/stories/ui/assets-panel";
const views = [
  "metadata",
  "chapters",
  "characters",
  "conversations",
  "variables",
  "assets",
  "settings",
] as const;
export default async function StoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; storyId: string }>;
  searchParams: Promise<{ view?: string; notice?: string }>;
}) {
  const { locale, storyId } = await params;
  if (!isLocale(locale) || !z.uuid().safeParse(storyId).success) notFound();
  const client = await createServerSupabase();
  if (!client) redirect(`/${locale}/sign-in`);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) redirect(`/${locale}/sign-in`);
  const draft = await createStoryRepository(client).load(storyId);
  if (!draft) notFound();
  const query = await searchParams,
    view = z.enum(views).catch("metadata").parse(query.view),
    t = storyCopy(locale),
    context = { locale, draft, view };
  return (
    <main id="content" className="shell story-workspace">
      <Link className="workspace-back" href={`/${locale}/stories`}>
        {t.back}
      </Link>
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">{t.draft}</p>
          <h1>{draft.metadata.title}</h1>
        </div>
        <p className="field-hint">
          {draft.chapters.flatMap((c) => c.scenes)[0] && (
            <Link
              className="button button-primary"
              href={`/${locale}/stories/${storyId}/studio/${draft.chapters.flatMap((c) => c.scenes)[0]!.id}`}
            >
              {locale === "fr" ? "Ouvrir le Studio" : "Open Studio"}
            </Link>
          )}
          {t.revision} {draft.revision}
        </p>
      </div>
      <div className="workspace-grid">
        <nav className="workspace-navigation" aria-label={t.title}>
          {views.map((v) => (
            <Link
              key={v}
              href={`/${locale}/stories/${storyId}?view=${v}`}
              aria-current={view === v ? "page" : undefined}
            >
              {t[v]}
            </Link>
          ))}
        </nav>
        <section className="workspace-panel" aria-labelledby="panel-title">
          <h2 id="panel-title">{t[view]}</h2>
          {query.notice === "saved" && (
            <p className="notice" role="status">
              {t.saved}
            </p>
          )}
          {view === "metadata" ? (
            <OverviewPanel context={context} />
          ) : view === "chapters" ? (
            <ChaptersPanel context={context} />
          ) : view === "characters" ? (
            <CharactersPanel context={context} />
          ) : view === "conversations" ? (
            <ConversationsPanel context={context} />
          ) : view === "variables" ? (
            <VariablesPanel context={context} />
          ) : view === "assets" ? (
            <AssetsPanel context={context} />
          ) : (
            <SettingsPanel context={context} />
          )}
        </section>
      </div>
    </main>
  );
}
