import { z } from "zod";
import { identifierSchema } from "../../story/identifiers";
export const endingSchema = z.strictObject({ endingId: identifierSchema });
