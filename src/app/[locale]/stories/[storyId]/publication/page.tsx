import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { isLocale } from "@/i18n/locales";
import { member } from "@/domains/publication/server/access";
import { releaseSchema } from "@/domains/publication/model/release";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import { publicationCopy } from "@/domains/publication/ui/copy";
import { PublicationPanel } from "@/domains/publication/ui/publication-panel";
import "@/domains/publication/ui/publication.css";
export default async function PublicationPage({
  params,
}: {
  params: Promise<{ locale: string; storyId: string }>;
}) {
  const { locale, storyId } = await params;
  if (!isLocale(locale) || !z.uuid().safeParse(storyId).success) notFound();
  const access = await member().catch(() => null);
  if (!access) redirect(`/${locale}/sign-in`);
  const { client, user } = access;
  const draft = await createStoryRepository(client).load(storyId);
  if (!draft) notFound();
  const releases = await client
    .from("story_releases")
    .select("*")
    .eq("story_id", storyId)
    .eq("owner_id", user.id)
    .order("number", { ascending: false });
  if (releases.error) throw Error("Publication unavailable");
  const t = publicationCopy(locale);
  return (
    <main id="content" className="shell publication-page">
      <Link href={`/${locale}/stories/${storyId}`}>{t.back}</Link>
      <header>
        <p className="eyebrow">{draft.metadata.title}</p>
        <h1>{t.title}</h1>
      </header>
      <PublicationPanel
        draft={draft}
        releases={releases.data.map((r) => releaseSchema.parse(r))}
        locale={locale}
      />
    </main>
  );
}
