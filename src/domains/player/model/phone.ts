import { z } from "zod";
import type { NarrativeState } from "@/core";
export const phoneSchema = z.strictObject({
  screen: z.enum(["home", "messages", "contacts", "notifications", "settings"]),
  conversationId: z.string().nullable(),
  readHeads: z.record(z.string(), z.number().int().nonnegative()),
  textSize: z.enum(["normal", "large"]),
  reduceMotion: z.boolean(),
  sound: z.boolean(),
});
export type PhoneState = z.infer<typeof phoneSchema>;
export const newPhone = (): PhoneState => ({
  screen: "home",
  conversationId: null,
  readHeads: {},
  textSize: "normal",
  reduceMotion: false,
  sound: false,
});
export function unread(
  state: NarrativeState,
  phone: PhoneState,
  conversationId: string,
  playerId: string,
) {
  return (state.conversations[conversationId] ?? []).filter(
    (m) =>
      m.sequence > (phone.readHeads[conversationId] ?? 0) &&
      m.senderId !== playerId,
  );
}
/** Most recent unread incoming message outside the thread currently being read. */
export function otherUnreadThread(
  state: NarrativeState,
  phone: PhoneState,
  playerId: string,
) {
  let latestSequence = 0,
    latestId: string | null = null;
  for (const [id, messages] of Object.entries(state.conversations)) {
    if (id === phone.conversationId) continue;
    const floor = Math.max(latestSequence, phone.readHeads[id] ?? 0);
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i]!;
      if (message.sequence <= floor) break;
      if (message.senderId !== playerId) {
        latestSequence = message.sequence;
        latestId = id;
        break;
      }
    }
  }
  return latestId;
}
export function readConversation(
  phone: PhoneState,
  state: NarrativeState,
  id: string,
): PhoneState {
  return {
    ...phone,
    screen: "messages",
    conversationId: id,
    readHeads: {
      ...phone.readHeads,
      [id]: state.conversations[id]?.at(-1)?.sequence ?? 0,
    },
  };
}
