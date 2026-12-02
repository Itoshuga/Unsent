import { diagnostic, type Result } from "@/core/shared/diagnostics";
import { conversationAtInsertion } from "./conversation-context";
import { applyStudioCommand } from "./commands";
import type { SceneDocument, StudioScene } from "./schema";
export interface WritingInput {
  text: string;
  batch: boolean;
  conversationId?: string;
  senderId: string;
  after?: { blockId: string; portId: string } | undefined;
}
export function writeMessages(
  document: SceneDocument,
  source: StudioScene,
  input: WritingInput,
  id: () => string,
): Result<SceneDocument> {
  const messages = input.batch
    ? input.text.split(/\r?\n/).filter((line) => line.trim())
    : [input.text];
  const chat =
    input.conversationId === undefined
      ? conversationAtInsertion(
          source,
          document.graph,
          input.after ? { after: input.after } : undefined,
        )
      : source.context.conversations.find(
          (chat) => chat.id === input.conversationId,
        );
  if (
    !chat?.participantIds.includes(input.senderId) ||
    !messages.length ||
    messages.length > 50 ||
    messages.some((t) => !t.trim() || t.length > 8000)
  )
    return { ok: false, diagnostics: [diagnostic("studio.writing_invalid")] };
  let current = document,
    after = input.after;
  for (const text of messages) {
    const key = id(),
      point = after
        ? current.layout.nodes.find((n) => n.id === after!.blockId)
        : undefined;
    const result = applyStudioCommand(
      current,
      {
        type: "block.add",
        block: {
          id: key,
          type: "message.text",
          version: 1,
          config: {
            text,
            ...(input.conversationId === undefined
              ? {}
              : { conversationId: input.conversationId }),
            senderId: input.senderId,
          },
        },
        position: {
          id: key,
          x: Math.min(990_000, (point?.x ?? 0) + 360),
          y: point?.y ?? current.graph.blocks.length * 180,
        },
        ...(after ? { after } : {}),
      },
      source,
      id,
    );
    if (!result.ok) return result;
    current = result.value;
    after = { blockId: key, portId: "next" };
  }
  return { ok: true, value: current };
}
