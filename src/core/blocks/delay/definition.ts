import { defineBlock } from "../definition";
import { delaySchema } from "./schema";
import { executeDelay, resumeDelay } from "./executor";
export const delayBlock = defineBlock({
  type: "delay",
  version: 1,
  category: "immersion",
  schema: delaySchema,
  ports: () => [{ id: "next", required: true }],
  draftPorts: () => [{ id: "next", required: true }],
  validate: () => [],
  execute: executeDelay,
  resume: resumeDelay,
});
