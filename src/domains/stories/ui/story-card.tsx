"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, LockKeyhole } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { StorySummary } from "../ports/story-repository";
import { storyCopy } from "./copy";
import { libraryCopy } from "./library-copy";

export function StoryCard({
  story,
  locale,
  cleanupForm,
}: {
  story: StorySummary;
  locale: Locale;
  cleanupForm?: ReactNode;
}) {
  const t = storyCopy(locale),
    l = libraryCopy(locale);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const cover =
    story.coverAssetId && story.state === "active"
      ? `/${locale}/stories/${story.id}/assets/${story.coverAssetId}/file?variant=thumbnail`
      : null;
  const date = new Date(story.updatedAt);
  let language = story.language;
  try {
    language =
      new Intl.DisplayNames(locale, { type: "language" }).of(story.language) ??
      story.language;
  } catch {
    /* Preserve an otherwise valid author-provided language tag. */
  }
  const content = (
    <>
      <div className="story-card-cover" aria-hidden="true">
        <span className="story-cover-letter">
          {Array.from(story.title.trim())[0]?.toLocaleUpperCase(locale)}
        </span>
        <BookOpen className="story-cover-icon" size={27} strokeWidth={1.2} />
        {cover && cover !== failedImage && (
          <Image
            src={cover}
            alt=""
            fill
            unoptimized
            sizes="(max-width: 620px) 100vw, (max-width: 1100px) 50vw, 33vw"
            onError={() => setFailedImage(cover)}
          />
        )}
      </div>
      <div className="story-card-body">
        <div className="story-card-kind">
          <span>
            <LockKeyhole size={12} aria-hidden="true" />
            {t.draft}
          </span>
        </div>
        <h3>{story.title}</h3>
        <p className="story-card-meta">
          <span>{language}</span>
          <span aria-hidden="true">·</span>
          <span>
            {story.chapterCount}{" "}
            {story.chapterCount === 1 ? l.chapter : l.chapters}
          </span>
        </p>
        <div className="story-card-footer">
          <time
            dateTime={story.updatedAt}
            title={
              new Intl.DateTimeFormat(locale, {
                dateStyle: "long",
                timeStyle: "short",
                timeZone: "UTC",
              }).format(date) + " UTC"
            }
          >
            {l.updated}{" "}
            {new Intl.DateTimeFormat(locale, {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            }).format(date)}
          </time>
          {story.state === "active" && (
            <ArrowUpRight size={19} aria-hidden="true" />
          )}
        </div>
      </div>
    </>
  );
  return (
    <li className="story-card">
      <article>
        {story.state === "active" ? (
          <Link
            className="story-card-link"
            href={`/${locale}/stories/${story.id}`}
            aria-label={`${t.open} ${story.title}`}
          >
            {content}
          </Link>
        ) : (
          <>
            {content}
            <details className="story-card-cleanup">
              <summary>{t.deleting}</summary>
              {cleanupForm}
            </details>
          </>
        )}
      </article>
    </li>
  );
}
