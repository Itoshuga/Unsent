import { readVariable } from "../../story/variables";
import type { BlockContext, BlockOutcome } from "../contracts";
import type { AssignmentConfig } from "./schema";
export function executeAssignment(
  config: AssignmentConfig,
  context: BlockContext,
): BlockOutcome {
  const value =
    config.value.kind === "literal"
      ? config.value.value
      : readVariable(context.variables, config.value, context.address.sceneId)
          .value;
  return {
    effects: [{ type: "variable.changed", reference: config.reference, value }],
    control: { kind: "continue", portId: "next" },
  };
}
