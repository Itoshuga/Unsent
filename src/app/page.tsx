import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale, defaultLocale } from "@/i18n/locales";

export default async function IndexPage() {
  const locale = (await cookies()).get("unsent-locale")?.value;
  redirect(`/${isLocale(locale) ? locale : defaultLocale}`);
}
