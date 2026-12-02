import { defineBlock } from "../definition";
import { chapterWaitSchema } from "./schema";
import { executeChapterWait } from "./executor";
export const chapterWaitBlock = defineBlock({
  type: "chapter.wait",
  version: 1,
  category: "system",
  schema: chapterWaitSchema,
  ports: () => [],
  draftPorts: () => [],
  validate: () => [],
  execute: executeChapterWait,
});
