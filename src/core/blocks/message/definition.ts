import { defineBlock } from "../definition";
import { diagnostic } from "../../shared/diagnostics";
import { messageSchema } from "./schema";
import { executeMessage } from "./executor";

export const messageBlock = defineBlock({
  type: "message.text",
  version: 1,
  category: "communication",
  schema: messageSchema,
  ports: () => [{ id: "next", required: true }],
  draftPorts: () => [{ id: "next", required: true }],
  validate(config, { story }) {
    if (!config.conversationId)
      return story.characters.has(config.senderId)
        ? []
        : [diagnostic("conversation.character_missing", ["senderId"])];
    const conversation = story.conversations.get(config.conversationId);
    if (!conversation)
      return [diagnostic("conversation.missing", ["conversationId"])];
    return conversation.participantIds.includes(config.senderId)
      ? []
      : [diagnostic("message.sender_not_participant", ["senderId"])];
  },
  execute: executeMessage,
});
