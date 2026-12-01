"use client";
import { useParams } from "next/navigation";
import { isLocale } from "@/i18n/locales";
import { studioCopy } from "@/domains/studio/ui/copy";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const { locale } = useParams(),
    t = studioCopy(isLocale(locale) ? locale : "fr");
  return (
    <main id="content" className="studio-loading">
      <h1>{t.errorTitle}</h1>
      <p>{t.errorHint}</p>
      <button className="button button-primary" onClick={reset}>
        {t.retry}
      </button>
    </main>
  );
}
