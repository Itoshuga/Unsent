import Link from "next/link";
import { ArrowLeft, ArrowUpRight, LockKeyhole, Play } from "lucide-react";
import { z } from "zod";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import { storyCopy } from "@/domains/stories/ui/copy";
import { OverviewPanel } from "@/domains/stories/ui/overview-panel";
import { SettingsPanel } from "@/domains/stories/ui/settings-panel";
import { ChaptersPanel } from "@/domains/stories/ui/chapters-panel";
import { CharactersPanel } from "@/domains/stories/ui/characters-panel";
import { ConversationsPanel } from "@/domains/stories/ui/conversations-panel";
import { VariablesPanel } from "@/domains/stories/ui/variables-panel";
import { ProjectNavigation } from "@/domains/stories/ui/project-navigation";
import { workspaceCopy } from "@/domains/stories/ui/workspace-copy";
import "@/domains/stories/ui/workspace.css";
import { draftContentHash } from "@/infrastructure/supabase/story-command-identity";
const views = [
  "metadata",
  "chapters",
  "characters",
  "conversations",
  "variables",
  "settings",
] as const;
export default async function StoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; storyId: string }>;
  searchParams: Promise<{
    view?: string;
    notice?: string;
    commit?: string;
    media?: string;
  }>;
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
  const query = await searchParams;
  if (query.view === "assets")
    redirect(`/${locale}/stories/${storyId}?view=settings&media=1`);
  const view = z.enum(views).catch("metadata").parse(query.view),
    t = storyCopy(locale),
    w = workspaceCopy(locale),
    context = {
      locale,
      draft,
      view,
      mediaOpen: query.media === "1",
      baselineHash: draftContentHash(draft),
    };
  const scenes = draft.chapters.flatMap((c) => c.scenes);
  const start = scenes.find((s) => s.id === draft.entrySceneId) ?? scenes[0];
  return (
    <main id="content" className="shell story-workspace">
      <Link className="project-back" href={`/${locale}/stories`}>
        <ArrowLeft size={15} aria-hidden="true" />
        {t.back}
      </Link>
      <header className="project-heading">
        <div>
          <p className="project-status">
            <LockKeyhole size={12} aria-hidden="true" />
            {t.draft}
          </p>
          <h1>{draft.metadata.title}</h1>
          <p className="project-story-count">
            {draft.chapters.length}{" "}
            {draft.chapters.length === 1 ? w.chapter : w.chapters}
            <span>·</span>
            {scenes.length} {scenes.length === 1 ? w.scene : w.scenes}
          </p>
        </div>
        <div className="project-heading-actions">
          <Link
            className="project-button"
            href={`/${locale}/stories/${storyId}/publication`}
          >
            {locale === "fr" ? "Publication" : "Publishing"}
          </Link>
          <Link
            className="project-button"
            href={`/${locale}/stories/${storyId}/player`}
          >
            <Play size={15} aria-hidden="true" />
            {w.player}
          </Link>
          <Link
            className="project-button is-primary"
            href={
              start
                ? `/${locale}/stories/${storyId}/studio/${start.id}`
                : `/${locale}/stories/${storyId}?view=chapters`
            }
          >
            {start ? w.studio : t.chapters}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </header>
      <div className="project-workspace-grid">
        <ProjectNavigation
          locale={locale}
          storyId={storyId}
          view={view}
          counts={{
            chapters: draft.chapters.length,
            characters: draft.characters.length,
            conversations: draft.conversations.length,
            variables: draft.variables.length,
          }}
        />
        <section
          key={query.commit ?? "initial"}
          className="project-panel"
          aria-labelledby="panel-title"
        >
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
          ) : (
            <SettingsPanel context={context} />
          )}
        </section>
      </div>
    </main>
  );
}
