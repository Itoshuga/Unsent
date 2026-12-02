import { useState } from "react";
import { MessageCircle, MessagesSquare, Search } from "lucide-react";
import { CharacterAvatar } from "@/domains/stories/ui/project-components";
import { storyCopy } from "@/domains/stories/ui/copy";
import type { Locale } from "@/i18n/locales";
import type { StudioContext } from "../model/schema";
import type { ReactNode } from "react";
import { say } from "./copy";

type DirectoryProps = {
  source: StudioContext;
  locale: Locale;
  actions?: (id: string, title: string) => ReactNode;
};

function matches(text: string, query: string, locale: Locale) {
  const normalize = (value: string) =>
    value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale);
  return normalize(text).includes(normalize(query.trim()));
}

function DirectorySearch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="resource-search">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function CharacterDirectory({
  source,
  locale,
  actions,
  selection,
  onToggle,
  limit,
}: DirectoryProps & {
  selection?: string[];
  onToggle?: (id: string) => void;
  limit?: number;
}) {
  const [query, setQuery] = useState("");
  const characters = source.characters.filter((person) =>
    matches(person.displayName, query, locale),
  );
  return (
    <>
      {source.characters.length > 8 && (
        <DirectorySearch
          label={say(locale, "Rechercher un personnage", "Find a character")}
          value={query}
          onChange={setQuery}
        />
      )}
      <ul
        className="resource-directory-list"
        aria-label={storyCopy(locale).characters}
        data-picker={!!selection}
      >
        {characters.map((person) => {
          const picked = selection?.includes(person.id) ?? false;
          const identity = (
            <>
              <span className="resource-avatar" aria-hidden="true">
                <CharacterAvatar
                  name={person.displayName}
                  color={person.color}
                  assetId={person.avatarAssetId}
                  storyId={source.storyId}
                  locale={locale}
                />
              </span>
              <span className="resource-person-name">{person.displayName}</span>
              {source.settings.playerCharacterId === person.id && (
                <small className="resource-player">
                  {say(locale, "Joueur", "Player")}
                </small>
              )}
            </>
          );
          return (
            <li key={person.id}>
              {selection && onToggle ? (
                <label className="resource-person-row" data-picked={picked}>
                  {identity}
                  <input
                    type="checkbox"
                    aria-label={person.displayName}
                    checked={picked}
                    disabled={
                      !picked &&
                      limit !== undefined &&
                      selection.length >= limit
                    }
                    onChange={() => onToggle(person.id)}
                  />
                </label>
              ) : (
                <div className="resource-person-row">
                  {identity}
                  {actions?.(person.id, person.displayName)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!characters.length && (
        <p className="studio-hint">
          {say(locale, "Aucun personnage trouvé.", "No matching characters.")}
        </p>
      )}
    </>
  );
}

export function ConversationDirectory({
  source,
  locale,
  actions,
}: DirectoryProps) {
  const [query, setQuery] = useState("");
  const names = new Map(source.characters.map((c) => [c.id, c.displayName]));
  const conversations = source.conversations
    .map((chat) => ({
      chat,
      members: chat.participantIds
        .map((id) => names.get(id))
        .filter(Boolean)
        .join(" · "),
    }))
    .filter(({ chat, members }) =>
      matches(chat.title + " " + members, query, locale),
    );
  return (
    <>
      {source.conversations.length > 8 && (
        <DirectorySearch
          label={say(
            locale,
            "Rechercher une conversation",
            "Find a conversation",
          )}
          value={query}
          onChange={setQuery}
        />
      )}
      <ul
        className="resource-directory-list"
        aria-label={storyCopy(locale).conversations}
      >
        {conversations.map(({ chat, members }) => {
          const Icon = chat.kind === "private" ? MessageCircle : MessagesSquare;
          return (
            <li className="resource-chat-row" key={chat.id}>
              <span className="resource-chat-icon">
                <Icon size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{chat.title}</strong>
                <small>{members}</small>
              </span>
              {actions?.(chat.id, chat.title)}
            </li>
          );
        })}
      </ul>
      {!conversations.length && (
        <p className="studio-hint">
          {say(
            locale,
            "Aucune conversation trouvée.",
            "No matching conversations.",
          )}
        </p>
      )}
    </>
  );
}
