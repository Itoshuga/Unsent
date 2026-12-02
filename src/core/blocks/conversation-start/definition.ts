import { z } from "zod";
import { identifierSchema } from "../../story/identifiers";
import { diagnostic } from "../../shared/diagnostics";
import { defineBlock } from "../definition";

export const conversationStartBlock = defineBlock({
  type: "conversation.start",
  version: 1,
  category: "communication",
  schema: z.strictObject({ conversationId: identifierSchema }),
  ports: () => [{ id: "next", required: true }],
  draftPorts: () => [{ id: "next", required: true }],
  validate({ conversationId }, { story }) {
    return story.conversations.has(conversationId)
      ? []
      : [diagnostic("conversation.missing", ["conversationId"])];
  },
  execute: ({ conversationId }) => ({
    effects: [{ type: "conversation.opened", conversationId }],
    control: { kind: "continue", portId: "next" },
  }),
});
