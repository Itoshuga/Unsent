"use client";
import { useParams } from "next/navigation";
import { communityCopy } from "@/domains/community/ui/copy";
export default function Loading() {
  const params = useParams(),
    t = communityCopy(params.locale === "en" ? "en" : "fr");
  return (
    <p className="shell community-loading" role="status">
      {t.loading}
    </p>
  );
}
