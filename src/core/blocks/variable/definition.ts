import { defineBlock } from "../definition";
import { diagnostic } from "../../shared/diagnostics";
import {
  definitionReference,
  variableKey,
  valueMatches,
} from "../../story/variables";
import { validateExpression } from "../../story/conditions";
import { assignmentSchema } from "./schema";
import { executeAssignment } from "./executor";
export const assignmentBlock = defineBlock({
  type: "variable.set",
  version: 1,
  category: "logic",
  schema: assignmentSchema,
  ports: () => [{ id: "next", required: true }],
  draftPorts: () => [{ id: "next", required: true }],
  validate(config, { story, address }) {
    const definition = story.variables.find(
      (item) =>
        variableKey(definitionReference(item)) ===
        variableKey(config.reference),
    );
    if (!definition) return [diagnostic("variable.missing", ["reference"])];
    const left = { kind: "variable" as const, ...config.reference };
    const issues = validateExpression(
      { op: "eq", left, right: config.value },
      story.variables,
      address.sceneId,
    );
    if (
      config.value.kind === "literal" &&
      !valueMatches(definition, config.value.value)
    )
      issues.push(diagnostic("variable.invalid_value", ["value"]));
    return issues;
  },
  execute: executeAssignment,
});
