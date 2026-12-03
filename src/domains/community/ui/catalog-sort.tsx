import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import type { Browse } from "../model/contracts";
import { communityCopy } from "./copy";
export function CatalogSort({
  input,
  locale,
}: {
  input: Browse;
  locale: Locale;
}) {
  const t = communityCopy(locale);
  return (
    <nav className="community-library-tabs" aria-label={t.sort}>
      {(["new", "updated", "popular", "rating"] as const).map((sort) => {
        const query = new URLSearchParams();
        for (const key of [
          "q",
          "genre",
          "tag",
          "language",
          "age",
          "completion",
        ] as const)
          if (input[key]) query.set(key, input[key]);
        query.set("sort", sort);
        return (
          <Link
            key={sort}
            href={`/${locale}/community?${query}`}
            aria-current={input.sort === sort ? "page" : undefined}
          >
            {t[sort === "rating" ? "ratingSort" : sort]}
          </Link>
        );
      })}
    </nav>
  );
}
