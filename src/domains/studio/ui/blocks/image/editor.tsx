import { useState, useRef, useEffect, useId } from "react";
import {
  InlineImageField,
  type ImageSelection,
} from "@/domains/stories/ui/inline-image-field";
import { ImageUploadFault } from "@/domains/stories/ui/private-image-upload";
import { storyCopy } from "@/domains/stories/ui/copy";
import { workspaceCopy } from "@/domains/stories/ui/workspace-copy";
import type { StoryError } from "@/domains/stories/model/faults";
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
  const c = record(props.config),
    id = useId(),
    w = workspaceCopy(props.locale);
  const [selection, setSelection] = useState<ImageSelection | undefined>();
  const [uploading, setUploading] = useState(false),
    [error, setError] = useState<StoryError | null>(null);
  const command = useRef<{ file: File; signature: string; id: string } | null>(
    null,
  );
  const { onImagePending } = props;
  useEffect(() => {
    onImagePending?.(!!selection);
    return () => onImagePending?.(false);
  }, [selection, onImagePending]);
  const choose = (value: string) => {
    const a = props.source.context.assets.find((a) => a.id === value);
    props.onChange({
      ...c,
      assetId: value,
      altText: a?.altText ?? "",
      text: a?.label ?? "",
    });
  };
  async function upload() {
    if (!selection || !props.uploadImage) return;
    if (!selection.altText.trim() || !selection.label.trim()) {
      setError("invalid");
      return;
    }
    const signature = JSON.stringify([
      selection.label,
      selection.altText,
      selection.rightsBasis,
      selection.source,
    ]);
    if (
      !command.current ||
      command.current.file !== selection.file ||
      command.current.signature !== signature
    )
      command.current = {
        file: selection.file,
        signature,
        id: crypto.randomUUID(),
      };
    setUploading(true);
    setError(null);
    try {
      const asset = await props.uploadImage(selection, command.current.id);
      props.onChange({
        ...c,
        assetId: asset.id,
        altText: asset.altText,
        text: asset.label,
      });
      setSelection(undefined);
    } catch (e) {
      setError(
        e instanceof ImageUploadFault
          ? e.code
          : e instanceof Error && e.message === "conflict"
            ? "conflict"
            : "unavailable",
      );
    } finally {
      setUploading(false);
    }
  }
  return (
    <>
      <ConversationFields {...props} withSender />
      <Field label={say(props.locale, "Image privée", "Private image")}>
        <select
          required
          value={text(c.assetId)}
          onChange={(event) => {
            setSelection(undefined);
            choose(event.target.value);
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
      {props.uploadImage && (
        <div className="studio-inline-image">
          <label htmlFor={id}>{w.importImage}</label>
          <InlineImageField
            id={id}
            locale={props.locale}
            context={props.source.context}
            value={text(c.assetId)}
            selection={selection}
            onChange={choose}
            onSelection={setSelection}
            allowReuse={false}
          />
          {selection && (
            <>
              <p className="studio-hint">
                {say(
                  props.locale,
                  "Importez l’image avant de créer ou d’appliquer le bloc.",
                  "Upload the image before creating or applying the block.",
                )}
              </p>
              <button
                className="studio-primary"
                type="button"
                disabled={uploading}
                onClick={() => void upload()}
              >
                {uploading
                  ? w.imageProcessing
                  : say(
                      props.locale,
                      "Importer cette image",
                      "Upload this image",
                    )}
              </button>
            </>
          )}
          {error && (
            <p role="alert" className="studio-inline-image-error">
              {storyCopy(props.locale).errors[error]}
            </p>
          )}
        </div>
      )}
      {!selection && (
        <>
          <Field
            label={say(
              props.locale,
              "Description de l’image",
              "Image description",
            )}
          >
            <textarea
              required
              maxLength={500}
              value={text(c.altText)}
              onChange={(event) =>
                props.onChange({ ...c, altText: event.target.value })
              }
            />
          </Field>
          <Field label={say(props.locale, "Légende", "Caption")}>
            <textarea
              required
              maxLength={8000}
              value={text(c.text)}
              onChange={(event) =>
                props.onChange({ ...c, text: event.target.value })
              }
            />
          </Field>
        </>
      )}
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
