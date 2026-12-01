"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAppOrigin } from "@/config/server-env";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { isLocale, type Locale } from "@/i18n/locales";
import {
  authErrorCode,
  authDestination,
  displayNameSchema,
  emailSchema,
  passwordSchema,
  signInSchema,
  signUpSchema,
  type AuthMode,
  type FormState,
} from "./model/auth";

export async function submitAuth(
  mode: AuthMode,
  locale: Locale,
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  if (!isLocale(locale)) return { status: "error", error: "unavailable" };
  const email =
    typeof form.get("email") === "string"
      ? String(form.get("email")).trim()
      : "";
  const displayName =
    typeof form.get("displayName") === "string"
      ? String(form.get("displayName"))
      : "";
  const input = { email, displayName, password: form.get("password") };
  const schema =
    mode === "sign-up"
      ? signUpSchema
      : mode === "sign-in"
        ? signInSchema
        : mode === "forgot-password"
          ? emailSchema.transform((value) => ({ email: value }))
          : passwordSchema.transform((value) => ({ password: value }));
  const result = schema.safeParse(
    mode === "forgot-password"
      ? email
      : mode === "reset-password"
        ? input.password
        : input,
  );
  if (!result.success) {
    const issue = result.error.issues[0];
    const message = issue?.message;
    const error =
      message === "invalid_email" ||
      message === "invalid_name" ||
      message === "invalid_password"
        ? message
        : "invalid_password";
    return {
      status: "error",
      error,
      field: String(
        issue?.path[0] ?? (mode === "forgot-password" ? "email" : "password"),
      ),
      email,
      displayName,
    };
  }
  const client = await createServerSupabase();
  if (!client)
    return { status: "error", error: "unavailable", email, displayName };
  let destination: string | null = null;
  try {
    if (mode === "sign-in") {
      const { error } = await client.auth.signInWithPassword(
        signInSchema.parse(input),
      );
      if (error) return { status: "error", error: authErrorCode(error), email };
      destination = `/${locale}/account`;
    } else if (mode === "sign-up") {
      const parsed = signUpSchema.parse(input);
      const target = new URL(`/${locale}/auth/confirm`, getAppOrigin());
      target.searchParams.set("next", authDestination(locale, "signup"));
      const { error } = await client.auth.signUp({
        email: parsed.email,
        password: parsed.password,
        options: {
          data: { display_name: parsed.displayName },
          emailRedirectTo: target.toString(),
        },
      });
      if (error)
        return {
          status: "error",
          error: authErrorCode(error),
          email,
          displayName,
        };
      return { status: "success", message: "checkEmail", email, displayName };
    } else if (mode === "forgot-password") {
      const target = new URL(`/${locale}/auth/confirm`, getAppOrigin());
      target.searchParams.set("next", authDestination(locale, "recovery"));
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: target.toString(),
      });
      if (
        error &&
        (error.status === 429 ||
          error.status === undefined ||
          error.status >= 500)
      )
        return { status: "error", error: authErrorCode(error), email };
      return { status: "success", message: "resetSent", email };
    } else if (mode === "reset-password") {
      const {
        data: { user },
        error: identityError,
      } = await client.auth.getUser();
      if (!user || identityError)
        return { status: "error", error: "invalid_session" };
      const { error } = await client.auth.updateUser({
        password: passwordSchema.parse(input.password),
      });
      if (error) return { status: "error", error: authErrorCode(error) };
      const { error: signOutError } = await client.auth.signOut({
        scope: "global",
      });
      if (signOutError) return { status: "error", error: "unavailable" };
      destination = `/${locale}/sign-in?notice=passwordUpdated`;
    } else return { status: "error", error: "unavailable" };
  } catch {
    return { status: "error", error: "unavailable", email, displayName };
  }
  revalidatePath("/", "layout");
  redirect(destination);
}

export async function signOut(locale: Locale) {
  if (!isLocale(locale)) redirect("/fr/sign-in");
  const client = await createServerSupabase();
  if (!client) redirect(`/${locale}/sign-in`);
  const { error } = await client.auth.signOut();
  if (error) redirect(`/${locale}/account?notice=signOutFailed`);
  revalidatePath("/", "layout");
  redirect(`/${locale}/sign-in`);
}

export async function updateProfile(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const parsed = displayNameSchema.safeParse(form.get("displayName"));
  if (!parsed.success)
    return { status: "error", error: "invalid_name", field: "displayName" };
  const client = await createServerSupabase();
  if (!client) return { status: "error", error: "unavailable" };
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) return { status: "error", error: "invalid_session" };
  const { error: updateError } = await client
    .from("profiles")
    .update({ display_name: parsed.data })
    .eq("user_id", user.id)
    .select("user_id")
    .single();
  if (updateError) return { status: "error", error: "save_failed" };
  revalidatePath("/", "layout");
  return { status: "success", message: "saved", displayName: parsed.data };
}
