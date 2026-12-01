import { headers } from "next/headers";
import { isLocale } from "@/i18n/locales";
import { studioCopy } from "@/domains/studio/ui/copy";
export default async function Loading() {
  const locale = (await headers()).get("x-unsent-locale"),
    t = studioCopy(isLocale(locale) ? locale : "fr");
  return (
    <main id="content" className="studio-loading" aria-busy="true">
      <p>{t.loading}</p>
      <div />
      <div />
    </main>
  );
}
