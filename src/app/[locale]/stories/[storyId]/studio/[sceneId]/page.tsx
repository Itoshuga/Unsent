import { readEditorPlacement } from "@/domains/preferences/model/studio-preferences";
import { z } from "zod";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { identifierSchema } from "@/core/story/identifiers";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createSceneRepository } from "@/infrastructure/supabase/scene-repository";
import { Studio } from "@/domains/studio/ui/studio";
export default async function StudioPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ panel?: string }>;
  params: Promise<{ locale: string; storyId: string; sceneId: string }>;
}) {
  const { locale, storyId, sceneId } = await params;
  if (
    !isLocale(locale) ||
    !z.uuid().safeParse(storyId).success ||
    !identifierSchema.safeParse(sceneId).success
  )
    notFound();
  const client = await createServerSupabase();
  if (!client) redirect(`/${locale}/sign-in`);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) redirect(`/${locale}/sign-in`);
  const source = await createSceneRepository(client).load(storyId, sceneId);
  if (!source) notFound();
  return (
    <Studio
      key={`${storyId}:${sceneId}:${locale}`}
      source={source}
      initialPanel={
        (await searchParams).panel === "scenes" ? "scenes" : undefined
      }
      initialPlacement={readEditorPlacement(user.user_metadata)}
      ownerId={user.id}
      locale={locale}
    />
  );
}
