import { z } from "zod";
import { addressSchema } from "../../story/identifiers";
export const transitionSchema = z.strictObject({ target: addressSchema });
export type TransitionConfig = z.infer<typeof transitionSchema>;
