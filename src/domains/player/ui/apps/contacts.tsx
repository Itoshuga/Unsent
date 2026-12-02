/* eslint-disable @next/next/no-img-element */
import { useContext } from "react";
import { PublishedMediaContext } from "@/domains/progression/ui/media-context";
import type { PhoneAppProps } from "./contracts";
import { playerCopy } from "../copy";
export function ContactsApp({ run, session, locale }: PhoneAppProps) {
  const { source } = run,
    t = playerCopy(locale),
    playerId = source.story.settings.playerCharacterId,
    conversations = session.visibleConversations,
    releaseId = useContext(PublishedMediaContext);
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
                  src={
                    releaseId
                      ? `/${locale}/releases/${releaseId}/assets/${c.avatarAssetId}?variant=thumbnail`
                      : `/${locale}/stories/${source.story.storyId}/assets/${c.avatarAssetId}/file?variant=thumbnail`
                  }
                />
              ) : (
                <span className="phone-avatar" style={{ background: c.color }}>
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
              conversations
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
}
