import { StudioPreferencesForm } from "@/domains/preferences/studio-preferences-form";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { readEditorPlacement } from "@/domains/preferences/model/studio-preferences";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { getDictionary } from "@/i18n/dictionaries";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { SignOutForm } from "@/domains/identity/sign-out-form";
import { ProfileForm } from "@/domains/profiles/profile-form";

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const client = await createServerSupabase();
  if (!client) redirect(`/${locale}/sign-in`);
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (!user || authError) redirect(`/${locale}/sign-in`);
  const { data: profile, error } = await client
    .from("profiles")
    .select("display_name")
    .eq("user_id", user.id)
    .single();
  if (error || !profile) throw new Error("Unable to load account profile.");
  const { notice } = await searchParams;
  return (
    <main id="content" className="shell account-layout">
      <div className="page-heading">
        <p className="eyebrow">{t.common.account}</p>
        <h1>{t.account.title}</h1>
        <p className="muted">{t.account.intro}</p>
      </div>
      {notice === "signOutFailed" && (
        <p className="notice notice-error" role="alert">
          {t.auth.errors.unavailable}
        </p>
      )}
      <div className="account-grid">
        <section className="form-panel">
          <h2 className="section-title">{t.account.profile}</h2>
          <ProfileForm locale={locale} displayName={profile.display_name} />
          <p className="small-note">
            {t.account.email}
            <br />
            <span className="text-foreground">{user.email}</span>
          </p>
        </section>
        <section className="py-4">
          <h2 className="section-title">{t.account.next}</h2>
          <p className="muted">{t.account.nextText}</p>
          <Link
            href={`/${locale}/stories`}
            className="button button-primary mt-4"
          >
            {t.account.stories}
          </Link>
        </section>
      </div>
      <section
        id="studio-preferences"
        className="form-panel account-studio-preferences"
      >
        <h2 className="section-title">{studioPreferencesCopy(locale).title}</h2>
        <p>{studioPreferencesCopy(locale).intro}</p>
        <StudioPreferencesForm
          locale={locale}
          value={readEditorPlacement(user.user_metadata)}
        />
      </section>
      <SignOutForm locale={locale} ownerId={user.id} label={t.common.signOut} />
    </main>
  );
}
