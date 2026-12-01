import { z } from "zod";
import { identifierSchema } from "../../story/identifiers";
export const chapterWaitSchema = z.strictObject({
  continuationId: identifierSchema,
});
