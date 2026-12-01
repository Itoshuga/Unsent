"use client";

import { usePathname } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { localeFromPath } from "@/i18n/locales";
import { Button } from "@/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = getDictionary(localeFromPath(usePathname()));
  return (
    <main id="content" className="shell settings">
      <div className="page-heading">
        <h1>{t.error.title}</h1>
        <p>{t.error.description}</p>
      </div>
      <Button onClick={reset}>{t.common.retry}</Button>
    </main>
  );
}
