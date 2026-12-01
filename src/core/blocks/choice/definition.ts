import { defineBlock } from "../definition";
import { diagnostic } from "../../shared/diagnostics";
import { validateExpression } from "../../story/conditions";
import { choiceSchema } from "./schema";
import { executeChoice, resumeChoice } from "./executor";
export const choiceBlock = defineBlock({
  type: "choice",
  version: 1,
  category: "logic",
  schema: choiceSchema,
  ports: (config) => config.options.map(({ id }) => ({ id, required: true })),
  validate(config, { story, address }) {
    const conversation = story.conversations.get(config.conversationId);
    const issues = !conversation
      ? [diagnostic("conversation.missing", ["conversationId"])]
      : !conversation.participantIds.includes(story.playerCharacterId)
        ? [diagnostic("choice.player_not_participant", ["conversationId"])]
        : [];
    for (const option of config.options)
      if (option.condition)
        issues.push(
          ...validateExpression(
            option.condition,
            story.variables,
            address.sceneId,
          ),
        );
    return issues;
  },
  execute: executeChoice,
  resume: resumeChoice,
});
