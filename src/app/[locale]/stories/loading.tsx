import { headers } from "next/headers";
import { localeFromPath } from "@/i18n/locales";
import { storyCopy } from "@/domains/stories/ui/copy";
export default async function Loading() {
  const locale = (await headers()).get("x-unsent-locale");
  const t = storyCopy(localeFromPath(`/${locale}`));
  return (
    <main id="content" className="shell account-layout" aria-busy="true">
      <p role="status">{t.title}…</p>
    </main>
  );
}
