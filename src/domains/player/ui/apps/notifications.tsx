import type { PhoneAppProps } from "./contracts";
import { playerCopy } from "../copy";
import { unread } from "../../model/phone";
export function NotificationsApp({ run, session, locale }: PhoneAppProps) {
  const { state, phone, source } = run,
    t = playerCopy(locale),
    playerId = source.story.settings.playerCharacterId;

  const list = source.story.conversations
    .flatMap((c) => unread(state, phone, c.id, playerId).map((m) => ({ c, m })))
    .sort((a, b) => b.m.sequence - a.m.sequence)
    .slice(0, 50);
  return (
    <div className="phone-list">
      {!list.length && <p className="phone-empty">{t.emptyNotifications}</p>}
      {list.map(({ c, m }) => (
        <button key={m.id} onClick={() => void session.openConversation(c.id)}>
          <span>
            <strong>{c.title}</strong>
            <small>{m.text}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
