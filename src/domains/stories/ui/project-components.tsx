import Image from "next/image";
import { BookOpen } from "lucide-react";
import type { ReactNode, CSSProperties } from "react";
import type { Locale } from "@/i18n/locales";
export function PanelHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="project-panel-heading">
      <div>
        <h2 id="panel-title">{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}
export function ProjectEmpty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="project-empty">
      <BookOpen size={27} strokeWidth={1.4} aria-hidden="true" />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function CharacterAvatar({
  name,
  assetId,
  locale,
  storyId,
  color,
}: {
  name: string;
  assetId?: string | undefined;
  locale: Locale;
  storyId: string;
  color: string;
}) {
  return (
    <span
      className="project-avatar"
      style={{ "--character-color": color } as CSSProperties}
    >
      {assetId ? (
        <Image
          fill
          unoptimized
          sizes="48px"
          src={`/${locale}/stories/${storyId}/assets/${assetId}/file?variant=thumbnail`}
          alt=""
        />
      ) : (
        name.slice(0, 1).toLocaleUpperCase(locale)
      )}
    </span>
  );
}
