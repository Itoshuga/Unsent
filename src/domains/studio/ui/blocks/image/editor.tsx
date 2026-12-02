import { ImageIcon } from "lucide-react";
import { say } from "../../copy";
import {
  ConversationFields,
  Field,
  record,
  text,
  type BlockContribution,
  type BlockEditorProps,
} from "../shared";
function Editor(props: BlockEditorProps) {
  const c = record(props.config);
  return (
    <>
      <ConversationFields {...props} withSender />
      <Field label={say(props.locale, "Image privée", "Private image")}>
        <select
          required
          value={text(c.assetId)}
          onChange={(e) => {
            const a = props.source.context.assets.find(
              (a) => a.id === e.target.value,
            );
            props.onChange({
              ...c,
              assetId: e.target.value,
              altText: a?.altText ?? "",
              text: a?.label ?? "",
            });
          }}
        >
          <option value="">
            {say(props.locale, "Choisir une image", "Choose an image")}
          </option>
          {props.source.context.assets
            .filter((a) => a.state === "ready")
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
        </select>
      </Field>
      <Field
        label={say(props.locale, "Description de l’image", "Image description")}
      >
        <textarea
          required
          maxLength={500}
          value={text(c.altText)}
          onChange={(e) => props.onChange({ ...c, altText: e.target.value })}
        />
      </Field>
      <Field label={say(props.locale, "Légende", "Caption")}>
        <textarea
          required
          maxLength={8000}
          value={text(c.text)}
          onChange={(e) => props.onChange({ ...c, text: e.target.value })}
        />
      </Field>
    </>
  );
}
export const imageEditor: BlockContribution = {
  type: "message.image",
  icon: ImageIcon,
  tone: "sage",
  title: (l) => say(l, "Message image", "Image message"),
  description: (l) =>
    say(
      l,
      "Partager une image de la bibliothèque privée.",
      "Share an image from the private library.",
    ),
  defaults: (source) => ({
    conversationId: source.context.conversations[0]?.id ?? "",
    senderId:
      source.context.conversations[0]?.participantIds.find(
        (id) => id !== source.context.settings.playerCharacterId,
      ) ?? "",
    assetId: "",
    altText: "",
    text: "",
  }),
  Editor,
  summary: (c) => text(record(c).text),
};
