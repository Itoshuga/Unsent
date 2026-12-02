import { z } from "zod";
import { identifierSchema } from "../../story/identifiers";
import { expressionSchema } from "../../story/conditions";
export const choiceSchema = z.strictObject({
  conversationId: identifierSchema.optional(),
  options: z
    .array(
      z.strictObject({
        id: identifierSchema,
        text: z.string().min(1).max(8000),
        condition: expressionSchema.optional(),
      }),
    )
    .min(1)
    .max(100),
});
export type ChoiceConfig = z.infer<typeof choiceSchema>;
