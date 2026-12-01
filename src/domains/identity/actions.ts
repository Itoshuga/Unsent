"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { isLocale, type Locale } from "@/i18n/locales";

export async function signOut(locale: Locale) {
  if (!isLocale(locale)) redirect("/fr/sign-in");
  const client = await createServerSupabase();
  if (!client) redirect(`/${locale}/sign-in`);
  const { error } = await client.auth.signOut();
  if (error) redirect(`/${locale}/account?notice=signOutFailed`);
  revalidatePath("/", "layout");
  redirect(`/${locale}/sign-in`);
}
