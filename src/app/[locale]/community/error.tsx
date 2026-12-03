"use client";
import { useParams } from "next/navigation";
import { communityCopy } from "@/domains/community/ui/copy";
export default function CommunityError({ reset }: { reset: () => void }) {
  const params = useParams(),
    t = communityCopy(params.locale === "en" ? "en" : "fr");
  return (
    <main id="content" className="shell community-empty">
      <h1>{t.loadError}</h1>
      <button className="button button-primary" onClick={reset}>
        {t.retry}
      </button>
    </main>
  );
}
