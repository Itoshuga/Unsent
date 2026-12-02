import { MessagesSquare } from "lucide-react";
import { say } from "../../copy";
import {
  ConversationFields,
  record,
  text,
  type BlockContribution,
  type BlockEditorProps,
} from "../shared";

function Editor(props: BlockEditorProps) {
  const chat = props.source.context.conversations.find(
    (c) => c.id === record(props.config).conversationId,
  );
  return (
    <>
      <ConversationFields {...props} opener />
      {chat && (
        <p className="studio-hint">
          {props.source.context.characters
            .filter((person) => chat.participantIds.includes(person.id))
            .map((person) => person.displayName)
            .join(", ")}
        </p>
      )}
    </>
  );
}

export const conversationStartEditor: BlockContribution = {
  type: "conversation.start",
  icon: MessagesSquare,
  tone: "sky",
  title: (locale) => say(locale, "Début de conversation", "Start conversation"),
  description: (locale) =>
    say(
      locale,
      "Ouvrir un fil privé ou un groupe pour les messages qui suivent.",
      "Open a private or group chat for the following messages.",
    ),
  defaults: (source) => ({
    conversationId:
      source.context.conversations.length === 1
        ? source.context.conversations[0]!.id
        : "",
  }),
  Editor,
  summary: (config, source) =>
    source.context.conversations.find(
      (chat) => chat.id === text(record(config).conversationId),
    )?.title ?? "",
};
