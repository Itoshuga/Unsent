import type { PhoneAppProps } from "./apps/contracts";
import { phoneApps, appName } from "./apps";
import { playerCopy } from "./copy";
import { unread } from "../model/phone";
function HomeApp({ run, session, locale }: PhoneAppProps) {
  const { state, phone, source } = run,
    t = playerCopy(locale),
    playerId = source.story.settings.playerCharacterId;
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
}
export function PhoneScreens(props: PhoneAppProps) {
  if (props.run.phone.screen === "home") return <HomeApp {...props} />;
  const Screen = phoneApps.find((a) => a.id === props.run.phone.screen)?.Screen;
  return Screen ? <Screen {...props} /> : null;
}
