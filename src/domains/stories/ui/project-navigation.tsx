"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  FileText,
  Layers3,
  Users,
  MessagesSquare,
  Braces,
  Settings2,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
export const projectViews = [
  "metadata",
  "chapters",
  "characters",
  "conversations",
  "variables",
  "settings",
] as const;
export type ProjectView = (typeof projectViews)[number];
const icons = {
  metadata: FileText,
  chapters: Layers3,
  characters: Users,
  conversations: MessagesSquare,
  variables: Braces,
  settings: Settings2,
};
export function ProjectNavigation({
  locale,
  storyId,
  view,
  counts,
}: {
  locale: Locale;
  storyId: string;
  view: ProjectView;
  counts: Partial<Record<ProjectView, number>>;
}) {
  const t = storyCopy(locale),
    w = workspaceCopy(locale),
    nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    if (
      active &&
      nav.current &&
      window.matchMedia("(max-width: 900px)").matches
    )
      nav.current.scrollLeft = active.offsetLeft - nav.current.offsetLeft - 16;
  }, [view]);
  return (
    <nav ref={nav} className="project-navigation" aria-label={t.title}>
      {projectViews.map((item, index) => {
        const Icon = icons[item];
        return (
          <div key={item} className="project-nav-item">
            {(index === 0 || index === 4) && (
              <p>{index === 0 ? w.design : w.logic}</p>
            )}
            <Link
              href={`/${locale}/stories/${storyId}?view=${item}`}
              aria-current={view === item ? "page" : undefined}
              aria-label={t[item]}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{t[item]}</span>
              {counts[item] !== undefined && <small>{counts[item]}</small>}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
