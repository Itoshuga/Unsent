import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/locales";
import { communityMember } from "./repository";
const current = cache(communityMember);
export async function communityAccess(locale: Locale) {
  try {
    return await current();
  } catch (error) {
    const code = error instanceof Error ? error.message : "unavailable";
    if (code === "unauthorized") redirect(`/${locale}/sign-in`);
    if (code === "community_closed") return null;
    throw error;
  }
}
