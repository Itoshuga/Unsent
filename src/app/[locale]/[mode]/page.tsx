import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, type Locale } from "@/i18n/locales";
import { getPublicSupabaseConfig } from "@/config/public-env";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { isAuthMode, type AuthMode } from "@/domains/identity/model/auth";
import { AuthForm } from "@/domains/identity/auth-form";
import { BrandMark } from "@/ui/brand-mark";
import "@/domains/identity/auth.css";

type RouteParams = Promise<{ locale: string; mode: string }>;

function pageCopy(locale: Locale, mode: AuthMode) {
  const { auth } = getDictionary(locale);
  const screens = {
    "sign-in": { title: auth.signIn, intro: auth.signInIntro },
    "sign-up": { title: auth.signUp, intro: auth.signUpIntro },
    "forgot-password": { title: auth.forgot, intro: auth.forgotIntro },
    "reset-password": { title: auth.reset, intro: auth.resetIntro },
  };
  return screens[mode];
}

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const { locale, mode } = await params;
  if (!isLocale(locale) || !isAuthMode(mode)) return {};
  return { title: pageCopy(locale, mode).title };
}

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: RouteParams;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { locale, mode } = await params;
  if (!isLocale(locale) || !isAuthMode(mode)) notFound();
  const t = getDictionary(locale);
  const client = await createServerSupabase();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (user && (mode === "sign-in" || mode === "sign-up"))
    redirect(`/${locale}/account`);
  const { title, intro } = pageCopy(locale, mode);
  const { notice } = await searchParams;
  return (
    <main id="content" className="auth-page">
      <div className="auth-panel">
        <header className="auth-heading">
          <h1>{title}</h1>
          <p>{intro}</p>
        </header>
        {notice === "passwordUpdated" && (
          <p role="status" className="notice">
            {t.auth.passwordUpdated}
          </p>
        )}
        {notice === "expired" && (
          <p role="alert" className="notice notice-error">
            {t.auth.expired}
          </p>
        )}
        {mode === "sign-in" && notice === "confirmationSignIn" && (
          <p role="status" className="notice">
            {t.auth.confirmationSignIn}
          </p>
        )}
        {mode === "forgot-password" && notice === "recoveryContextMissing" && (
          <p role="alert" className="notice notice-error">
            {t.auth.recoveryContextMissing}
          </p>
        )}
        {mode === "reset-password" && !user ? (
          <>
            <p className="notice">{t.auth.recoveryRequired}</p>
            <Link
              className="button button-primary auth-submit"
              href={`/${locale}/forgot-password`}
            >
              {t.auth.requestNewLink}
            </Link>
          </>
        ) : (
          <AuthForm
            key={mode}
            mode={mode}
            locale={locale}
            available={getPublicSupabaseConfig() !== null}
          />
        )}
      </div>
      <div className="auth-art" aria-hidden="true">
        <BrandMark className="auth-art-mark" />
      </div>
    </main>
  );
}
