import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { isLocale } from "@/i18n/locales";
import { member } from "@/domains/publication/server/access";
import { loadRelease } from "@/domains/publication/server/repository";
import { releaseSchema } from "@/domains/publication/model/release";
import { PublishedLauncher } from "@/domains/progression/ui/published-launcher";
import { progressionCopy } from "@/domains/progression/ui/copy";
import "@/domains/publication/ui/publication.css";
export default async function ReleasePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; releaseId: string }>;
  searchParams: Promise<{ run?: string }>;
}) {
  const { locale, releaseId } = await params;
  if (!isLocale(locale) || !z.uuid().safeParse(releaseId).success) notFound();
  const access = await member().catch(() => null);
  if (!access) redirect(`/${locale}/sign-in`);
  const { client, user } = access;
  const release = await loadRelease(client, releaseId).catch(() => null);
  if (!release) notFound();
  const query = await searchParams,
    runId = z.uuid().safeParse(query.run);
  const next = await client
    .from("story_releases")
    .select("*")
    .eq("story_id", release.story_id)
    .gt("number", release.number)
    .neq("visibility", "blocked")
    .neq("visibility", "withdrawn")
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const latest = next.data ? releaseSchema.parse(next.data) : null,
    t = progressionCopy(locale);
  return (
    <main id="content" className="player-page">
      <header className="player-page-heading">
        <Link href={`/${locale}/progression`}>{t.back}</Link>
        <h1>{release.source.story.metadata.title}</h1>
      </header>
      <PublishedLauncher
        key={`${releaseId}:${runId.success ? runId.data : "new"}`}
        release={release}
        latest={latest}
        ownerId={user.id}
        locale={locale}
        runId={runId.success ? runId.data : null}
      />
    </main>
  );
}
