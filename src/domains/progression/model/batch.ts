import { z } from "zod";
import { controlSchema, messagesSchema } from "./checkpoint";
export const batchSchema = z.strictObject({
  id: z.uuid(),
  key: z.string().min(1).max(500),
  runId: z.uuid(),
  releaseId: z.uuid(),
  parentId: z.uuid().nullable(),
  control: controlSchema,
  messages: messagesSchema,
  events: z.array(z.json()).max(10000),
  localVersion: z.number().int().nonnegative(),
  expectedHead: z.number().int().min(-1),
});
