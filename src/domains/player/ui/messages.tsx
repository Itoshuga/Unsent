"use client";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/locales";
import type { PlayerSession } from "../application/session";
import type { PlayerSource } from "../model/source";
import type { PhoneState } from "../model/phone";
import type { NarrativeState } from "@/core";
import { playerCopy } from "./copy";
import { MessageImage } from "./media";
export function Conversation({
  state,
  phone,
  source,
  session,
  locale,
  onChoose,
  disabled,
}: {
  state: NarrativeState;
  phone: PhoneState;
  source: PlayerSource;
  session: PlayerSession;
  locale: Locale;
  onChoose: (waitId: string, optionId: string) => void;
  disabled: boolean;
}) {
  const id = phone.conversationId!,
    messages = state.conversations[id] ?? [],
    [pageEnd, setPageEnd] = useState<number | null>(null),
    scroll = useRef<HTMLDivElement>(null),
    [following, setFollowing] = useState(true),
    t = playerCopy(locale),
    last = messages.at(-1)?.sequence ?? 0;
  useEffect(() => {
    if (following) {
      const el = scroll.current;
      if (el) el.scrollTop = el.scrollHeight;
      const current = session.getSnapshot();
      if (
        (current.run.phone.readHeads[id] ?? 0) < last &&
        !current.busy &&
        !current.error
      )
        void session.openConversation(id);
    }
  }, [last, session, id, disabled, following]);
  const end = pageEnd ?? messages.length;
  const newMessage = !following && last > (phone.readHeads[id] ?? 0);
  const choice =
    state.status === "waiting" &&
    state.wait?.instruction.kind === "choice" &&
    state.wait.instruction.conversationId === id
      ? state.wait
      : null;
  const block = source.story.chapters
      .flatMap((c) => c.scenes)
      .find((s) => s.id === state.cursor.sceneId)
      ?.graph.blocks.find((b) => b.id === state.cursor.blockId),
    config = block?.config as
      { conversationId?: string; senderId?: string } | undefined;
  const typing =
    state.status === "running" &&
    block?.type.startsWith("message.") &&
    (config?.conversationId ?? state.activeConversationId) === id &&
    config?.senderId !== source.story.settings.playerCharacterId
      ? source.characters.find((c) => c.id === config?.senderId)
      : null;
  return (
    <>
      <div
        className="phone-message-history"
        ref={scroll}
        role="log"
        aria-label={t.messages}
        aria-live="off"
        onScroll={() => {
          const e = scroll.current;
          if (!e) return;
          const atBottom = e.scrollHeight - e.scrollTop - e.clientHeight < 60;
          setFollowing(atBottom && pageEnd === null);
          if (atBottom && pageEnd === null) {
            const current = session.getSnapshot();
            if ((current.run.phone.readHeads[id] ?? 0) < last)
              void session.openConversation(id);
          }
        }}
      >
        {end > 50 && (
          <button
            className="phone-older"
            onClick={() => {
              setPageEnd(Math.max(50, end - 50));
              setFollowing(false);
              if (scroll.current) scroll.current.scrollTop = 0;
            }}
          >
            {t.older}
          </button>
        )}
        {!messages.length && <p className="phone-empty">{t.emptyMessages}</p>}
        {messages.slice(Math.max(0, end - 50), end).map((m) => (
          <article
            key={m.id}
            className={`phone-message ${m.senderId === source.story.settings.playerCharacterId ? "from-player" : ""}`}
          >
            <p className="message-sender">
              {source.characters.find((c) => c.id === m.senderId)?.displayName}
            </p>
            {m.attachment && (
              <MessageImage
                assetId={m.attachment.assetId}
                altText={m.attachment.altText}
                source={source}
                locale={locale}
              />
            )}
            <p>{m.text}</p>
          </article>
        ))}
        {typing && (
          <p className="phone-typing">
            {typing.displayName} {t.typing}
            <span aria-hidden="true"> · · ·</span>
          </p>
        )}
      </div>
      {(newMessage || pageEnd !== null) && (
        <button
          className="phone-new"
          onClick={() => {
            if (scroll.current)
              scroll.current.scrollTop = scroll.current.scrollHeight;
            setPageEnd(null);
            setFollowing(true);
            void session.openConversation(id);
          }}
        >
          {pageEnd !== null ? t.latest : t.newMessages}
        </button>
      )}
      {choice?.instruction.kind === "choice" && (
        <section className="phone-choices" aria-label={t.choose}>
          <p>{t.choose}</p>
          {choice.instruction.options.map((o) => (
            <button
              key={o.id}
              disabled={disabled}
              onClick={() => onChoose(choice.id, o.id)}
            >
              {o.text}
            </button>
          ))}
        </section>
      )}
    </>
  );
}
