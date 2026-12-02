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
