"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  LockKeyhole,
  Plus,
  Search,
  X,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { StoryPage } from "../ports/story-repository";
import type { MutationAction } from "./mutation-form";
import { storyCopy } from "./copy";
import { libraryCopy } from "./library-copy";
import { StoryCard } from "./story-card";
import { CreateStoryDialog } from "./create-story-dialog";

const searchText = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

function showCreationDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  dialog
    .querySelector<HTMLInputElement>('input[name="title"]')
    ?.focus({ preventScroll: true });
}

export function StoryLibrary({
  locale,
  page,
  hasPrevious,
  cleanupNotice,
  createAction,
  cleanupForms,
}: {
  locale: Locale;
  page: StoryPage;
  hasPrevious: boolean;
  cleanupNotice: boolean;
  createAction: MutationAction;
  cleanupForms: Record<string, ReactNode>;
}) {
  const t = storyCopy(locale),
    l = libraryCopy(locale);
  const dialog = useRef<HTMLDialogElement>(null),
    searchInput = useRef<HTMLInputElement>(null),
    opener = useRef<HTMLButtonElement>(null),
    primaryCreation = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  useEffect(() => {
    const openFromLink = () => {
      if (window.location.hash === "#new-story" && !dialog.current?.open) {
        opener.current = primaryCreation.current;
        showCreationDialog(dialog.current);
      }
    };
    openFromLink();
    window.addEventListener("hashchange", openFromLink);
    return () => window.removeEventListener("hashchange", openFromLink);
  }, []);
  const filtered = page.stories
    .filter((story) =>
      searchText(story.title).includes(searchText(query.trim())),
    )
    .sort((a, b) => {
      if (sort === "alphabetical")
        return a.title.localeCompare(b.title, locale);
      const difference = Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      return (
        (sort === "oldest" ? -difference : difference) ||
        a.id.localeCompare(b.id)
      );
    });
  const openCreation = (event: MouseEvent<HTMLButtonElement>) => {
    opener.current = event.currentTarget;
    showCreationDialog(dialog.current);
  };
  const clearSearch = () => {
    setQuery("");
    searchInput.current?.focus();
  };
  return (
    <>
      <header className="library-heading">
        <div>
          <p className="library-eyebrow">{l.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className="library-intro">{l.intro}</p>
        </div>
        <button
          id="new-story"
          ref={primaryCreation}
          type="button"
          className="library-primary-button"
          onClick={openCreation}
        >
          <Plus size={18} aria-hidden="true" />
          {l.newStory}
        </button>
      </header>
      <p className="library-privacy">
        <LockKeyhole size={14} aria-hidden="true" />
        {l.privacy}
      </p>
      {cleanupNotice && (
        <p className="notice" role="status">
          {t.deleting}
        </p>
      )}
      {page.stories.length ? (
        <section
          className="library-collection"
          aria-labelledby="library-collection-title"
        >
          <div className="library-collection-heading">
            <h2 id="library-collection-title">
              {l.collection}
              <span>{page.stories.length}</span>
            </h2>
            <div className="library-tools">
              <div className="library-search">
                <Search size={17} aria-hidden="true" />
                <input
                  ref={searchInput}
                  type="search"
                  aria-label={l.search}
                  placeholder={l.searchPlaceholder}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    className="library-search-clear"
                    aria-label={l.clearSearch}
                    onClick={clearSearch}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="library-sort">
                <select
                  aria-label={l.sort}
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="recent">{l.recent}</option>
                  <option value="alphabetical">{l.alphabetical}</option>
                  <option value="oldest">{l.oldest}</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </div>
            </div>
          </div>
          {(page.next || hasPrevious) && (
            <p className="library-page-hint">{l.pageHint}</p>
          )}
          <p className="library-results" role="status">
            {filtered.length} {filtered.length === 1 ? l.story : l.stories}
          </p>
          {filtered.length ? (
            <ul className="library-story-grid">
              {filtered.map((story) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  locale={locale}
                  cleanupForm={cleanupForms[story.id]}
                />
              ))}
            </ul>
          ) : (
            <div className="library-no-results">
              <Search size={27} aria-hidden="true" />
              <h3>{l.noResults}</h3>
              <p>{l.noResultsText}</p>
              <button
                className="library-secondary-button"
                type="button"
                onClick={clearSearch}
              >
                {l.clearSearch}
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="library-empty-state">
          <div className="library-empty-symbol">
            <BookOpen size={35} strokeWidth={1.3} aria-hidden="true" />
          </div>
          <p className="library-eyebrow">{l.collection}</p>
          <h2>{t.empty}</h2>
          <p>{t.emptyText}</p>
          <button
            type="button"
            className="library-primary-button"
            onClick={openCreation}
          >
            <Plus size={18} aria-hidden="true" />
            {l.firstStory}
          </button>
        </section>
      )}
      {(hasPrevious || page.next) && (
        <nav className="library-pagination" aria-label={t.title}>
          {hasPrevious && (
            <Link
              className="library-secondary-button"
              href={`/${locale}/stories`}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {l.latest}
            </Link>
          )}
          {page.next && (
            <Link
              className="library-secondary-button"
              href={`/${locale}/stories?before=${encodeURIComponent(page.next.updatedAt)}&id=${page.next.id}`}
            >
              {t.more}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}
      <CreateStoryDialog
        locale={locale}
        dialogRef={dialog}
        action={createAction}
        onClose={() => {
          if (window.location.hash === "#new-story") {
            window.history.replaceState(
              window.history.state,
              "",
              window.location.pathname + window.location.search,
            );
          }
          opener.current?.focus({ preventScroll: true });
        }}
      />
    </>
  );
}
