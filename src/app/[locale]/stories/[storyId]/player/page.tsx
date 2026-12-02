import Link from "next/link";
import { z } from "zod";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import { sourceFromDraft } from "@/domains/player/model/source";
import { PlayerLauncher } from "@/domains/player/ui/launcher";
import { playerCopy } from "@/domains/player/ui/copy";
import { BrandMark } from "@/ui/brand-mark";
export default async function PlayerPage({
  params,
}: {
  params: Promise<{ locale: string; storyId: string }>;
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
  const source = sourceFromDraft(draft),
    t = playerCopy(locale);
  return (
    <main id="content" className="player-page">
      <header className="player-page-heading">
        <Link href={`/${locale}/stories/${storyId}`}>
          <BrandMark />
          <span>{t.exit}</span>
        </Link>
        <h1>{draft.metadata.title}</h1>
      </header>
      <PlayerLauncher
        storyId={storyId}
        ownerId={user.id}
        mode="play"
        locale={locale}
        source={source.ok ? source.value : null}
        diagnostics={source.ok ? [] : source.diagnostics}
      />
    </main>
  );
}
