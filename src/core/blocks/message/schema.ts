import { z } from "zod";
import { identifierSchema } from "../../story/identifiers";

export const messageSchema = z.strictObject({
  conversationId: identifierSchema.optional(),
  senderId: identifierSchema,
  text: z.string().min(1).max(8000),
});
export type MessageConfig = z.infer<typeof messageSchema>;
