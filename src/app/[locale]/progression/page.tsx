import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { member } from "@/domains/publication/server/access";
import { SavedGames } from "@/domains/progression/ui/saved-games";
import { progressionCopy } from "@/domains/progression/ui/copy";
import "@/domains/publication/ui/publication.css";
export default async function ProgressionPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const access = await member().catch(() => null);
  if (!access) redirect(`/${locale}/sign-in`);
  const { client, user } = access;
  const { data, error } = await client
    .from("player_runs")
    .select("id,release_id,updated_at,story_releases(source)")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw Error("Saved games unavailable");
  const t = progressionCopy(locale);
  const remote = (data ?? []).map((r) => {
    const source = r.story_releases?.source as
      { story?: { metadata?: { title?: string } } } | undefined;
    return {
      id: r.id,
      releaseId: r.release_id,
      updatedAt: r.updated_at,
      title: source?.story?.metadata?.title ?? t.published,
    };
  });
  return (
    <main id="content" className="shell publication-page">
      <Link href={`/${locale}/account`}>
        {locale === "fr" ? "Mon espace" : "My space"}
      </Link>
      <header>
        <h1>{t.saves}</h1>
      </header>
      <SavedGames ownerId={user.id} locale={locale} remote={remote} />
    </main>
  );
}
