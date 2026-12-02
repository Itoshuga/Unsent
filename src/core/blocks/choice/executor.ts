import { resolveConversation } from "../conversation-start/context";
import { evaluateExpression } from "../../story/conditions";
import { NarrativeFault } from "../../shared/diagnostics";
import type { DeepReadonly } from "../../shared/json";
import type { BlockContext, BlockOutcome, ResumeInput } from "../contracts";
import type { ChoiceConfig } from "./schema";

export function executeChoice(
  config: DeepReadonly<ChoiceConfig>,
  context: BlockContext,
): BlockOutcome {
  const options = config.options
    .filter(
      (option) =>
        !option.condition ||
        evaluateExpression(
          option.condition,
          context.variables,
          context.address.sceneId,
        ),
    )
    .map(({ id, text }) => ({ id, text }));
  if (!options.length) throw new NarrativeFault("choice.no_available_option");
  return {
    effects: [],
    control: {
      kind: "wait",
      instruction: {
        kind: "choice",
        conversationId: resolveConversation(config.conversationId, context),
        options,
      },
    },
  };
}
export function resumeChoice(
  config: DeepReadonly<ChoiceConfig>,
  context: BlockContext,
  input: ResumeInput,
): BlockOutcome {
  const wait = context.wait;
  if (input.kind !== "choice" || !wait || wait.instruction.kind !== "choice")
    throw new NarrativeFault("choice.invalid_resume");
  if (
    resolveConversation(config.conversationId, context) !==
    wait.instruction.conversationId
  )
    throw new NarrativeFault("choice.invalid_resume");
  const option = wait.instruction.options.find(
    ({ id }) => id === input.optionId,
  );
  if (!option) throw new NarrativeFault("choice.option_unavailable");
  return {
    effects: [
      { type: "choice.selected", waitId: wait.id, optionId: option.id },
      {
        type: "message.added",
        conversationId: wait.instruction.conversationId,
        senderId: context.playerCharacterId,
        text: option.text,
      },
    ],
    control: { kind: "continue", portId: option.id },
  };
}
