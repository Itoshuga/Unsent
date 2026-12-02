import { defineBlock } from "../definition";
import { validateExpression } from "../../story/conditions";
import { conditionSchema } from "./schema";
import { executeCondition } from "./executor";
export const conditionBlock = defineBlock({
  type: "condition",
  version: 1,
  category: "logic",
  schema: conditionSchema,
  ports: () => [
    { id: "true", required: true },
    { id: "false", required: true },
  ],
  draftPorts: () => [
    { id: "true", required: true },
    { id: "false", required: true },
  ],
  validate: (config, { story, address }) =>
    validateExpression(config.expression, story.variables, address.sceneId),
  execute: executeCondition,
});
