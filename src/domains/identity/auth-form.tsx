"use client";

import Link from "next/link";
import { ArrowRight, Eye, EyeOff, MailCheck } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { Field } from "@/ui/field";
import { Button } from "@/ui/button";
import { initialFormState, type AuthMode } from "./model/auth";
import { requestAuthentication } from "./request-authentication";

export function AuthForm({
  mode,
  locale,
  available,
}: {
  mode: AuthMode;
  locale: Locale;
  available: boolean;
}) {
  const t = getDictionary(locale);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const confirmation = useRef<HTMLDivElement>(null);
  const [state, action, pending] = useActionState(
    async (_previous: typeof initialFormState, form: FormData) => {
      setPasswordVisible(false);
      const result = await requestAuthentication(mode, locale, form);
      if (result.destination) window.location.assign(result.destination);
      return result;
    },
    initialFormState,
  );
  useEffect(() => {
    if (state.status === "success") confirmation.current?.focus();
    if (state.status === "error" && state.field)
      document.getElementById(state.field)?.focus();
  }, [state]);
  const submitLabel =
    mode === "sign-up"
      ? t.auth.submitSignUp
      : mode === "sign-in"
        ? t.auth.submitSignIn
        : mode === "forgot-password"
          ? t.auth.submitForgot
          : t.auth.submitReset;
  const fieldError =
    state.status === "error" && state.error && state.field
      ? t.auth.errors[state.error]
      : undefined;
  if (
    state.status === "success" &&
    (state.message === "checkEmail" || state.message === "resetSent")
  ) {
    return (
      <>
        <div
          className="auth-confirmation"
          role="status"
          tabIndex={-1}
          ref={confirmation}
        >
          <MailCheck size={24} aria-hidden="true" />
          <h2>{t.auth.checkInbox}</h2>
          {state.email && <strong dir="auto">{state.email}</strong>}
          <p>{t.auth[state.message]}</p>
        </div>
        <Link
          className="button button-primary auth-submit"
          href={`/${locale}/sign-in`}
        >
          {t.auth.backToSignIn}
        </Link>
        <p className="auth-switch">
          <a href={`/${locale}/${mode}`}>{t.auth.useAnotherEmail}</a>
        </p>
      </>
    );
  }
  return (
    <>
      {!available && (
        <p className="notice" role="status">
          {t.auth.unavailable}
        </p>
      )}
      <form action={action} className="auth-fields" aria-busy={pending}>
        {state.status === "error" && state.error && !state.field && (
          <p className="notice notice-error" role="alert">
            {t.auth.errors[state.error]}
          </p>
        )}
        {mode === "sign-up" && (
          <Field
            id="displayName"
            name="displayName"
            label={t.auth.name}
            autoComplete="nickname"
            maxLength={60}
            required
            defaultValue={state.displayName ?? ""}
            {...(state.field === "displayName" && fieldError
              ? { error: fieldError }
              : {})}
          />
        )}
        {mode !== "reset-password" && (
          <Field
            id="email"
            name="email"
            type="email"
            label={t.auth.email}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="email"
            maxLength={254}
            required
            defaultValue={state.email ?? ""}
            {...(state.field === "email" && fieldError
              ? { error: fieldError }
              : {})}
          />
        )}
        {mode !== "forgot-password" && (
          <Field
            id="password"
            name="password"
            type={passwordVisible ? "text" : "password"}
            label={
              mode === "reset-password" ? t.auth.newPassword : t.auth.password
            }
            labelAction={
              mode === "sign-in" && (
                <Link
                  className="auth-forgot"
                  href={`/${locale}/forgot-password`}
                >
                  {t.auth.forgotLink}
                </Link>
              )
            }
            inputAction={
              <button
                type="button"
                className="auth-reveal"
                aria-controls="password"
                aria-label={
                  passwordVisible ? t.auth.hidePassword : t.auth.showPassword
                }
                onClick={() => setPasswordVisible(!passwordVisible)}
              >
                {passwordVisible ? (
                  <EyeOff size={19} aria-hidden="true" />
                ) : (
                  <Eye size={19} aria-hidden="true" />
                )}
              </button>
            }
            autoCapitalize="none"
            spellCheck={false}
            autoComplete={
              mode === "sign-in" ? "current-password" : "new-password"
            }
            required
            minLength={mode === "sign-in" ? 1 : 12}
            maxLength={128}
            {...(mode !== "sign-in" ? { hint: t.auth.passwordHint } : {})}
            {...(state.field === "password" && fieldError
              ? { error: fieldError }
              : {})}
          />
        )}
        <Button
          type="submit"
          className="auth-submit"
          disabled={pending || !available}
        >
          {pending ? t.auth.pending : submitLabel}
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
      <p className="auth-switch">
        {mode === "sign-in"
          ? t.auth.noAccount
          : mode === "sign-up"
            ? t.auth.hasAccount
            : ""}{" "}
        <Link href={`/${locale}/${mode === "sign-in" ? "sign-up" : "sign-in"}`}>
          {mode === "sign-in"
            ? t.auth.signUpLink
            : mode === "sign-up"
              ? t.auth.signInLink
              : t.auth.backToSignIn}
        </Link>
      </p>
    </>
  );
}
