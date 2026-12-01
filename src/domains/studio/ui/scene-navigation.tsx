import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../model/schema";
import { studioCopy } from "./copy";
export function SceneNavigation({
  source,
  locale,
  canNavigate,
}: {
  source: StudioScene;
  locale: Locale;
  canNavigate: () => boolean;
}) {
  const t = studioCopy(locale);
  return (
    <>
      <div className="studio-panel-heading">
        <div>
          <p className="studio-overline">{t.draft}</p>
          <h2>{t.scenes}</h2>
        </div>
        <Layers size={18} />
      </div>
      <nav className="studio-scene-navigation" aria-label={t.navigate}>
        {source.context.chapters.map((chapter, i) => (
          <section key={chapter.id}>
            <h3>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {chapter.title}
            </h3>
            {chapter.scenes.map((scene, j) => (
              <Link
                prefetch={false}
                key={scene.id}
                href={`/${locale}/stories/${source.context.storyId}/studio/${scene.id}`}
                aria-current={scene.id === source.scene.id ? "page" : undefined}
                onNavigate={(e) => {
                  if (scene.id === source.scene.id || !canNavigate())
                    e.preventDefault();
                }}
              >
                <span>{String(j + 1).padStart(2, "0")}</span>
                {scene.title}
                <small>{scene.blockIds.length}</small>
              </Link>
            ))}
          </section>
        ))}
      </nav>
      <Link
        className="studio-resource-link"
        href={`/${locale}/stories/${source.context.storyId}?view=chapters`}
        onNavigate={(e) => {
          if (!canNavigate()) e.preventDefault();
        }}
      >
        {t.manage}
        <ArrowUpRight size={14} />
      </Link>
    </>
  );
}
