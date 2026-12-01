import { evaluateExpression, type Expression } from "../../story/conditions";
import type { BlockContext, BlockOutcome } from "../contracts";
export function executeCondition(
  config: { readonly expression: Expression },
  context: BlockContext,
): BlockOutcome {
  return {
    effects: [],
    control: {
      kind: "continue",
      portId: evaluateExpression(
        config.expression,
        context.variables,
        context.address.sceneId,
      )
        ? "true"
        : "false",
    },
  };
}
