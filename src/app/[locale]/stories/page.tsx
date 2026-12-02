import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import {
  createStoryRepository,
  cursorSchema,
} from "@/infrastructure/supabase/story-repository";
import { storyCopy } from "@/domains/stories/ui/copy";
import { StoryLibrary } from "@/domains/stories/ui/story-library";
import "@/domains/stories/ui/library.css";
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
  const cleanupForms = Object.fromEntries(
    page.stories
      .filter((story) => story.state === "deleting")
      .map((story) => [
        story.id,
        <MutationForm
          key={story.id}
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
        />,
      ]),
  );
  return (
    <main id="content" className="shell story-library">
      <StoryLibrary
        locale={locale}
        page={page}
        hasPrevious={cursor.success}
        cleanupNotice={query.notice === "cleanup"}
        cleanupForms={cleanupForms}
        createAction={createStoryAction.bind(
          null,
          locale,
          randomUUID(),
          randomUUID(),
        )}
      />
    </main>
  );
}
