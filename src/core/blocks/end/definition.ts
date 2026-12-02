import { defineBlock } from "../definition";
import { endingSchema } from "./schema";
import { executeEnding } from "./executor";
export const endingBlock = defineBlock({
  type: "story.end",
  version: 1,
  category: "system",
  schema: endingSchema,
  ports: () => [],
  draftPorts: () => [],
  validate: () => [],
  execute: executeEnding,
});
