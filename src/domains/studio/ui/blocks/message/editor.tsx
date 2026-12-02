import { MessageSquare } from "lucide-react";
import { say, studioCopy } from "../../copy";
import {
  ConversationFields,
  Field,
  record,
  text,
  type BlockContribution,
  type BlockEditorProps,
} from "../shared";
function Editor(props: BlockEditorProps) {
  const c = record(props.config),
    t = studioCopy(props.locale);
  return (
    <>
      <Field label={t.text}>
        <textarea
          required
          rows={4}
          placeholder={say(
            props.locale,
            "Écrire le message…",
            "Write the message…",
          )}
          maxLength={8000}
          value={text(c.text)}
          onChange={(e) => props.onChange({ ...c, text: e.target.value })}
        />
      </Field>
      <ConversationFields {...props} withSender />
    </>
  );
}
export const messageEditor: BlockContribution = {
  type: "message.text",
  icon: MessageSquare,
  tone: "sage",
  title: (l) => say(l, "Message texte", "Text message"),
  description: (l) =>
    say(
      l,
      "Une voix, une conversation, quelques mots.",
      "A voice, a conversation, a few words.",
    ),
  defaults: (source) => ({
    conversationId: source.context.conversations[0]?.id ?? "",
    senderId:
      source.context.conversations[0]?.participantIds.find(
        (id) => id !== source.context.settings.playerCharacterId,
      ) ??
      source.context.conversations[0]?.participantIds[0] ??
      "",
    text: "",
  }),
  Editor,
  summary: (c) => text(record(c).text),
};
