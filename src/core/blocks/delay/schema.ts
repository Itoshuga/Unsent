import { z } from "zod";
export const delaySchema = z.strictObject({
  durationMs: z.number().int().min(0).max(31_536_000_000),
  mode: z.enum(["elapsed", "active"]),
});
export type DelayConfig = z.infer<typeof delaySchema>;
