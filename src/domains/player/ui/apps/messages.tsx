import type { PhoneAppProps } from "./contracts";
import { playerCopy } from "../copy";
import { unread } from "../../model/phone";
export function MessagesApp({ run, session, locale }: PhoneAppProps) {
  const { state, phone, source } = run,
    t = playerCopy(locale),
    playerId = source.story.settings.playerCharacterId,
    conversations = session.visibleConversations.sort(
      (a, b) =>
        (state.conversations[b.id]?.at(-1)?.sequence ?? 0) -
        (state.conversations[a.id]?.at(-1)?.sequence ?? 0),
    );
  return (
    <div className="phone-list">
      {!conversations.length && <p>{t.emptyMessages}</p>}
      {conversations.map((c) => {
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
}
