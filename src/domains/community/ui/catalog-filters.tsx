import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import type { Browse } from "../model/contracts";
import { communityCopy } from "./copy";
export function CatalogFilters({
  input,
  genres,
  tags,
  languages,
  locale,
}: {
  input: Browse;
  genres: readonly string[];
  tags: readonly string[];
  languages: readonly string[];
  locale: Locale;
}) {
  const t = communityCopy(locale),
    options = (values: readonly string[], current: string) => [
      ...new Set([...values, ...(current ? [current] : [])]),
    ];
  return (
    <form
      className="community-search"
      action={`/${locale}/community`}
      method="get"
    >
      <div className="community-search-bar">
        <label>
          <span className="sr-only">{t.search}</span>
          <input
            type="search"
            name="q"
            defaultValue={input.q}
            placeholder={t.query}
            maxLength={120}
          />
        </label>
        <button className="button button-primary" type="submit">
          {t.searchButton}
        </button>
      </div>
      <details className="community-filter-details">
        <summary>{t.filters}</summary>
        <div className="community-filter-grid">
          {genres.length > 0 || input.genre ? (
            <label>
              {t.genre}
              <select
                aria-label={t.genre}
                name="genre"
                defaultValue={input.genre}
              >
                <option value="">{t.all}</option>
                {options(genres, input.genre).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ) : null}
          {tags.length > 0 || input.tag ? (
            <label>
              {t.tag}
              <select aria-label={t.tag} name="tag" defaultValue={input.tag}>
                <option value="">{t.all}</option>
                {options(tags, input.tag).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ) : null}
          <label>
            {t.language}
            <select
              aria-label={t.language}
              name="language"
              defaultValue={input.language}
            >
              <option value="">{t.all}</option>
              {options(languages, input.language).map((v) => (
                <option key={v} value={v}>
                  {v.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.age}
            <select aria-label={t.age} name="age" defaultValue={input.age}>
              <option value="">{t.all}</option>
              <option value="all">{t.allAges}</option>
              {["12", "16", "18"].map((v) => (
                <option key={v} value={v}>
                  {v}+
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.completion}
            <select
              aria-label={t.completion}
              name="completion"
              defaultValue={input.completion}
            >
              <option value="">{t.all}</option>
              <option value="ongoing">{t.ongoing}</option>
              <option value="completed">{t.completed}</option>
            </select>
          </label>
          <label>
            {t.sort}
            <select aria-label={t.sort} name="sort" defaultValue={input.sort}>
              {(["new", "updated", "popular", "rating"] as const).map((v) => (
                <option key={v} value={v}>
                  {t[v === "rating" ? "ratingSort" : v]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Link href={`/${locale}/community`}>{t.reset}</Link>
      </details>
    </form>
  );
}
