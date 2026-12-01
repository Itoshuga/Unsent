"use client";

import Link from "next/link";
import { useActionState } from "react";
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
  const [state, action, pending] = useActionState(
    async (_previous: typeof initialFormState, form: FormData) => {
      const result = await requestAuthentication(mode, locale, form);
      if (result.destination) window.location.assign(result.destination);
      return result;
    },
    initialFormState,
  );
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
  return (
    <>
      {!available && (
        <p className="notice" role="status">
          {t.auth.unavailable}
        </p>
      )}
      <form action={action} className="form-stack" aria-busy={pending}>
        {state.status === "error" && state.error && !state.field && (
          <p className="notice notice-error" role="alert">
            {t.auth.errors[state.error]}
          </p>
        )}
        {state.status === "success" &&
          (state.message === "checkEmail" || state.message === "resetSent") && (
            <p className="notice" role="status">
              {t.auth[state.message]}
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
            type="password"
            label={
              mode === "reset-password" ? t.auth.newPassword : t.auth.password
            }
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
        {mode === "sign-in" && (
          <Link className="text-sm" href={`/${locale}/forgot-password`}>
            {t.auth.forgotLink}
          </Link>
        )}
        <Button type="submit" disabled={pending || !available}>
          {pending ? t.auth.pending : submitLabel}
        </Button>
      </form>
      <p className="form-alternative">
        {mode === "sign-in" ? t.auth.noAccount : t.auth.hasAccount}{" "}
        <Link href={`/${locale}/${mode === "sign-in" ? "sign-up" : "sign-in"}`}>
          {mode === "sign-in" ? t.auth.signUpLink : t.auth.signInLink}
        </Link>
      </p>
    </>
  );
}
