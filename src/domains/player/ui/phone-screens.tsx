/* eslint-disable @next/next/no-img-element */
import type { Locale } from "@/i18n/locales";
import type { PlayerSession } from "../application/session";
import type { LocalRun } from "../ports/run-repository";
import { unread } from "../model/phone";
import { phoneApps, appName } from "./apps";
import { playerCopy } from "./copy";
export function PhoneScreens({
  run,
  session,
  locale,
  onSound,
}: {
  run: LocalRun;
  session: PlayerSession;
  locale: Locale;
  onSound: (on: boolean) => void;
}) {
  const { state, phone, source } = run,
    t = playerCopy(locale),
    playerId = source.story.settings.playerCharacterId;
  if (phone.screen === "home")
    return (
      <div className="phone-home">
        <p className="phone-home-label">unsent</p>
        <h2>{source.story.metadata.title}</h2>
        <p>{source.story.metadata.synopsis}</p>
        <div className="phone-app-grid">
          {phoneApps
            .filter((a) => source.story.settings.enabledApps.includes(a.id))
            .map(({ id, icon: Icon }) => {
              const total =
                id === "messages" || id === "notifications"
                  ? source.story.conversations.reduce(
                      (n, c) => n + unread(state, phone, c.id, playerId).length,
                      0,
                    )
                  : 0;
              return (
                <button
                  key={id}
                  onClick={() =>
                    void session.phone({
                      ...phone,
                      screen: id,
                      conversationId: null,
                    })
                  }
                >
                  <Icon size={28} />
                  <span>{appName(id, locale)}</span>
                  {total > 0 && (
                    <b aria-label={`${total} ${t.unread}`}>{total}</b>
                  )}
                </button>
              );
            })}
        </div>
      </div>
    );
  if (phone.screen === "messages")
    return (
      <div className="phone-list">
        {!source.story.conversations.length && <p>{t.emptyMessages}</p>}
        {source.story.conversations.map((c) => {
          const last = state.conversations[c.id]?.at(-1),
            count = unread(state, phone, c.id, playerId).length;
          return (
            <button
              key={c.id}
              onClick={() => void session.openConversation(c.id)}
            >
              <span className="phone-avatar">{c.title.slice(0, 1)}</span>
              <span>
                <strong>{c.title}</strong>
                <small>{last?.text ?? t.emptyMessages}</small>
              </span>
              {count > 0 && <b aria-label={`${count} ${t.unread}`}>{count}</b>}
            </button>
          );
        })}
      </div>
    );
  if (phone.screen === "contacts")
    return (
      <div className="phone-contacts">
        {source.characters
          .filter((c) => c.id !== playerId)
          .map((c) => (
            <article key={c.id}>
              <div className="contact-heading">
                {c.avatarAssetId ? (
                  <img
                    alt=""
                    width={48}
                    height={48}
                    src={`/${locale}/stories/${source.story.storyId}/assets/${c.avatarAssetId}/file?variant=thumbnail`}
                  />
                ) : (
                  <span
                    className="phone-avatar"
                    style={{ background: c.color }}
                  >
                    {c.displayName.slice(0, 1)}
                  </span>
                )}
                <h3>{c.displayName}</h3>
              </div>
              {c.biography && <p>{c.biography}</p>}
              {c.fictionalPhone && (
                <p>
                  <span>{t.phone}</span> · {c.fictionalPhone}
                </p>
              )}
              {source.story.settings.enabledApps.includes("messages") &&
                source.story.conversations
                  .filter((x) => x.participantIds.includes(c.id))
                  .map((x) => (
                    <button
                      key={x.id}
                      onClick={() => void session.openConversation(x.id)}
                    >
                      {x.title}
                    </button>
                  ))}
            </article>
          ))}
        {source.characters.length < 2 && <p>{t.noContacts}</p>}
      </div>
    );
  if (phone.screen === "notifications") {
    const list = source.story.conversations
      .flatMap((c) =>
        unread(state, phone, c.id, playerId).map((m) => ({ c, m })),
      )
      .sort((a, b) => b.m.sequence - a.m.sequence)
      .slice(0, 50);
    return (
      <div className="phone-list">
        {!list.length && <p className="phone-empty">{t.emptyNotifications}</p>}
        {list.map(({ c, m }) => (
          <button
            key={m.id}
            onClick={() => void session.openConversation(c.id)}
          >
            <span>
              <strong>{c.title}</strong>
              <small>{m.text}</small>
            </span>
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="phone-settings">
      <label>
        {t.textSize}
        <select
          value={phone.textSize}
          onChange={(e) =>
            void session.phone({
              ...phone,
              textSize: e.target.value === "large" ? "large" : "normal",
            })
          }
        >
          <option value="normal">{t.normal}</option>
          <option value="large">{t.large}</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={phone.reduceMotion}
          onChange={(e) =>
            void session.phone({ ...phone, reduceMotion: e.target.checked })
          }
        />
        {t.reduceMotion}
      </label>
      <label>
        <input
          type="checkbox"
          checked={phone.sound}
          onChange={(e) => onSound(e.target.checked)}
        />
        {t.sound}
      </label>
      <p>{t.fiction}</p>
    </div>
  );
}
