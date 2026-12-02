import { headers } from "next/headers";
import { localeFromPath } from "@/i18n/locales";
import { storyCopy } from "@/domains/stories/ui/copy";
import { libraryCopy } from "@/domains/stories/ui/library-copy";
import "@/domains/stories/ui/library.css";
export default async function Loading() {
  const locale = (await headers()).get("x-unsent-locale");
  const t = storyCopy(localeFromPath(`/${locale}`));
  const l = libraryCopy(localeFromPath(`/${locale}`));
  return (
    <main id="content" className="shell story-library" aria-busy="true">
      <header className="library-heading">
        <div>
          <p className="library-eyebrow">{l.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className="library-intro" role="status">
            {l.loading}
          </p>
        </div>
      </header>
      <div className="library-loading-grid" aria-hidden="true">
        {[0, 1, 2].map((key) => (
          <div className="library-loading-card" key={key}>
            <div />
            <span />
            <span />
          </div>
        ))}
      </div>
    </main>
  );
}
