import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/locales";
import { getPublicSupabaseConfig } from "@/config/public-env";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { isAuthMode } from "@/domains/identity/model/auth";
import { AuthForm } from "@/domains/identity/auth-form";

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; mode: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { locale, mode } = await params;
  if (!isLocale(locale) || !isAuthMode(mode)) notFound();
  const t = getDictionary(locale);
  const client = await createServerSupabase();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (user && (mode === "sign-in" || mode === "sign-up"))
    redirect(`/${locale}/account`);
  const title =
    mode === "sign-up"
      ? t.auth.signUp
      : mode === "sign-in"
        ? t.auth.signIn
        : mode === "forgot-password"
          ? t.auth.forgot
          : t.auth.reset;
  const intro =
    mode === "sign-up"
      ? t.auth.signUpIntro
      : mode === "sign-in"
        ? t.auth.signInIntro
        : mode === "forgot-password"
          ? t.auth.forgotIntro
          : t.auth.resetIntro;
  const { notice } = await searchParams;
  return (
    <main id="content" className="shell auth-layout">
      <section className="page-heading">
        <p className="eyebrow">{t.common.private}</p>
        <h1>{title}</h1>
        <p className="muted">{intro}</p>
      </section>
      <section className="form-panel" aria-label={title}>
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
              className="button button-primary"
              href={`/${locale}/forgot-password`}
            >
              {t.auth.forgotLink}
            </Link>
          </>
        ) : (
          <AuthForm
            mode={mode}
            locale={locale}
            available={getPublicSupabaseConfig() !== null}
          />
        )}
      </section>
    </main>
  );
}
