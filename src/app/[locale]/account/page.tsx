import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  AtSign,
  BookOpen,
  ChevronRight,
  PanelsTopLeft,
  UserRound,
} from "lucide-react";
import { isLocale } from "@/i18n/locales";
import { getDictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/domains/identity/current-user";
import { SignOutForm } from "@/domains/identity/sign-out-form";
import { getAccountProfile } from "@/domains/profiles/current-profile";
import { ProfileForm } from "@/domains/profiles/profile-form";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import "@/domains/preferences/personal-pages.css";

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
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/sign-in`);
  const profile = await getAccountProfile(user.id);
  if (!profile) throw new Error("Unable to load account profile.");
  const { notice } = await searchParams;
  return (
    <main id="content" className="personal-page">
      <header className="personal-heading">
        <h1>{t.common.account}</h1>
      </header>
      {notice === "signOutFailed" && (
        <p className="notice notice-error" role="alert">
          {t.auth.errors.unavailable}
        </p>
      )}
      <div className="personal-columns">
        <section className="personal-panel account-profile">
          <div className="account-identity">
            <span className="account-avatar" aria-hidden="true">
              <UserRound size={32} strokeWidth={1.6} />
            </span>
            <div>
              <h2 dir="auto">{profile.displayName}</h2>
              {user.email && (
                <p>
                  <span className="sr-only">{t.account.email}. </span>
                  <bdi>{user.email}</bdi>
                </p>
              )}
            </div>
          </div>
          <div className="personal-panel-body">
            <ProfileForm locale={locale} displayName={profile.displayName} />
            {profile.handle && (
              <Link
                className="account-handle"
                href={`/${locale}/community/settings#profile`}
              >
                <AtSign size={17} aria-hidden="true" />
                {profile.handle}
                <span>{t.account.editHandle}</span>
              </Link>
            )}
          </div>
        </section>
        <aside className="account-side">
          <h2>{t.account.shortcuts}</h2>
          <Link className="account-shortcut" href={`/${locale}/stories`}>
            <BookOpen size={19} aria-hidden="true" />
            <span>{t.account.stories}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
          <Link
            id="studio-preferences"
            className="account-shortcut"
            href={`/${locale}/preferences#studio-preferences`}
          >
            <PanelsTopLeft size={19} aria-hidden="true" />
            <span>{studioPreferencesCopy(locale).account}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
          <SignOutForm
            locale={locale}
            ownerId={user.id}
            label={t.common.signOut}
          />
        </aside>
      </div>
    </main>
  );
}
