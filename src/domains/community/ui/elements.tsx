import Link from "next/link";
import Image from "next/image";
import { BookOpen, Star, Heart, Users } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { StoryCard } from "../model/contracts";
import { communityCopy } from "./copy";
export function Cover({
  card,
  locale,
  large = false,
}: {
  card: Pick<StoryCard, "metadata" | "releaseId">;
  locale: Locale;
  large?: boolean;
}) {
  const t = communityCopy(locale);
  return (
    <div className={`community-cover${large ? " community-cover-large" : ""}`}>
      {card.metadata.coverAssetId ? (
        <Image
          unoptimized
          fill
          sizes={
            large
              ? "(max-width: 650px) 100vw, 45vw"
              : "(max-width: 650px) 100vw, 33vw"
          }
          src={`/${locale}/releases/${card.releaseId}/assets/${card.metadata.coverAssetId}`}
          alt={card.metadata.title}
          loading={large ? "eager" : "lazy"}
          decoding="async"
        />
      ) : (
        <div className="community-cover-type">
          <span aria-hidden="true">{Array.from(card.metadata.title)[0]}</span>
          <small>{t.noCover}</small>
        </div>
      )}
    </div>
  );
}
export function Rating({ card, locale }: { card: StoryCard; locale: Locale }) {
  const t = communityCopy(locale);
  return (
    <span className="community-rating">
      <Star size={15} aria-hidden="true" />
      {card.ratingCount
        ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(card.rating)} / 5 · ${card.ratingCount} ${card.ratingCount === 1 ? t.oneRating : t.ratings}`
        : t.noRatings}
    </span>
  );
}
export function StoryCardView({
  card,
  locale,
}: {
  card: StoryCard;
  locale: Locale;
}) {
  const t = communityCopy(locale),
    path = `/${locale}/community/stories/${card.storyId}`;
  return (
    <article className="community-story-card">
      <Link
        className="community-card-link"
        href={path}
        aria-label={card.metadata.title}
      >
        <Cover card={card} locale={locale} />
        <div className="community-card-copy">
          <div className="community-card-meta">
            <span>{card.metadata.language.toUpperCase()}</span>
            <span>
              {card.metadata.ageRating === "all"
                ? t.allAges
                : `${card.metadata.ageRating}+`}
            </span>
          </div>
          <h2>{card.metadata.title}</h2>
          <p>{card.metadata.synopsis}</p>
        </div>
      </Link>
      <footer>
        <Link
          className="community-author"
          href={`/${locale}/community/creators/${card.handle}`}
        >
          {card.displayName}
        </Link>
        <div className="community-card-facts">
          <span>
            <BookOpen size={14} aria-hidden="true" />
            {card.chapterCount}{" "}
            {card.chapterCount === 1 ? t.oneChapter : t.chapters}
          </span>
          <Rating card={card} locale={locale} />
        </div>
      </footer>
    </article>
  );
}
export function StoryGrid({
  cards,
  locale,
}: {
  cards: readonly StoryCard[];
  locale: Locale;
}) {
  return (
    <div className="community-story-grid">
      {cards.map((c) => (
        <StoryCardView key={c.storyId} card={c} locale={locale} />
      ))}
    </div>
  );
}
export function StoryStats({
  card,
  locale,
}: {
  card: StoryCard;
  locale: Locale;
}) {
  const t = communityCopy(locale);
  return (
    <div className="community-story-stats">
      <Rating card={card} locale={locale} />
      <span>
        <Users size={16} aria-hidden="true" />
        {card.playerCount} {card.playerCount === 1 ? t.onePlayer : t.players}
      </span>
      <span>
        <Heart size={16} aria-hidden="true" />
        {card.favoriteCount}{" "}
        {card.favoriteCount === 1 ? t.oneFavorite : t.favorites}
      </span>
    </div>
  );
}
export function EmptyCommunity({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="community-empty">
      <BookOpen size={30} aria-hidden="true" />
      <h2>{title}</h2>
      <p>{body}</p>
      {children}
    </section>
  );
}
