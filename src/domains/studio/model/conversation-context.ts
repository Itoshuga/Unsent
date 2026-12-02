import { conversationScope } from "@/core/story/conversation-flow";
import type { StudioGraph, StudioScene } from "./schema";

type Conversation = StudioScene["context"]["conversations"][number];
type Anchor = { after?: { blockId: string }; before?: { blockId: string } };

export function linkedConversation(
  source: StudioScene,
  graph: StudioGraph,
  blockId: string,
) {
  const scope = conversationScope(graph, blockId, source.incomingBlockIds);
  return !scope.unscoped && scope.conversationIds.length === 1
    ? source.context.conversations.find(
        (chat) => chat.id === scope.conversationIds[0],
      )
    : undefined;
}

export function conversationAtInsertion(
  source: StudioScene,
  graph: StudioGraph,
  target?: Anchor,
) {
  const previous =
    target?.after &&
    graph.blocks.find((block) => block.id === target.after?.blockId);
  if (previous?.type === "conversation.start") {
    const config = previous.config;
    const id =
      config && typeof config === "object" && "conversationId" in config
        ? config.conversationId
        : undefined;
    return source.context.conversations.find((chat) => chat.id === id);
  }
  const adjacent = previous?.id ?? target?.before?.blockId;
  return adjacent ? linkedConversation(source, graph, adjacent) : undefined;
}

export function defaultSender(
  chat: Conversation | undefined,
  playerId: string,
  previous?: string,
) {
  if (previous && chat?.participantIds.includes(previous)) return previous;
  return (
    chat?.participantIds.find((id) => id !== playerId) ??
    chat?.participantIds[0] ??
    ""
  );
}

export function messageDestination(
  source: StudioScene,
  linked: Conversation | undefined,
  follow: boolean,
  requirePlayer = false,
) {
  const player = source.context.settings.playerCharacterId;
  const chat = follow
    ? linked
    : source.context.conversations.find(
        (c) => !requirePlayer || c.participantIds.includes(player),
      );
  return {
    ...(follow ? {} : { conversationId: chat?.id ?? "" }),
    ...(!requirePlayer ? { senderId: defaultSender(chat, player) } : {}),
  };
}
