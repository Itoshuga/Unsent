import { identifierSchema } from "../../story/identifiers";
import { defineBlock } from "../definition";
import { diagnostic, type Diagnostic } from "../../shared/diagnostics";
import { validateExpression } from "../../story/conditions";
import { choiceSchema } from "./schema";
import { executeChoice, resumeChoice } from "./executor";
export const choiceBlock = defineBlock({
  type: "choice",
  version: 1,
  category: "logic",
  schema: choiceSchema,
  ports: (config) => config.options.map(({ id }) => ({ id, required: true })),
  draftPorts(input) {
    if (
      !input ||
      typeof input !== "object" ||
      !("options" in input) ||
      !Array.isArray(input.options)
    )
      return [];
    const ids = new Set<string>();
    for (const option of input.options as unknown[]) {
      if (
        option &&
        typeof option === "object" &&
        "id" in option &&
        typeof option.id === "string" &&
        identifierSchema.safeParse(option.id).success
      )
        ids.add(option.id);
    }
    return [...ids].map((id) => ({ id, required: true }));
  },
  validate(config, { story, address }) {
    const issues: Diagnostic[] = [];
    if (config.conversationId) {
      const conversation = story.conversations.get(config.conversationId);
      if (!conversation)
        issues.push(diagnostic("conversation.missing", ["conversationId"]));
      else if (!conversation.participantIds.includes(story.playerCharacterId))
        issues.push(
          diagnostic("choice.player_not_participant", ["conversationId"]),
        );
    }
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
