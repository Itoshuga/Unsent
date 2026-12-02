import { defineBlock } from "../definition";
import { diagnostic } from "../../shared/diagnostics";
import { resolveConversation } from "../conversation-start/context";
import { imageSchema } from "./schema";
export const imageBlock = defineBlock({
  type: "message.image",
  version: 1,
  category: "communication",
  schema: imageSchema,
  ports: () => [{ id: "next", required: true }],
  draftPorts: () => [{ id: "next", required: true }],
  validate(config, { story }) {
    const issues = [];
    if (
      config.conversationId
        ? !story.conversations
            .get(config.conversationId)
            ?.participantIds.includes(config.senderId)
        : !story.characters.has(config.senderId)
    )
      issues.push(diagnostic("message.invalid_participant", ["senderId"]));
    if (!story.assets.get(config.assetId)?.mimeType.startsWith("image/"))
      issues.push(diagnostic("asset.image_missing"));
    return issues;
  },
  execute: ({ conversationId, senderId, text, assetId, altText }, context) => ({
    effects: [
      {
        type: "message.added",
        conversationId: resolveConversation(conversationId, context),
        senderId,
        text,
        attachment: { kind: "image", assetId, altText },
      },
    ],
    control: { kind: "continue", portId: "next" },
  }),
});
