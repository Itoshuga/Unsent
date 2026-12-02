import { z } from "zod";
import { messageSchema } from "../message/schema";
import { identifierSchema } from "../../story/identifiers";
export const imageSchema = messageSchema.extend({
  assetId: identifierSchema,
  altText: z.string().trim().min(1).max(500),
});
