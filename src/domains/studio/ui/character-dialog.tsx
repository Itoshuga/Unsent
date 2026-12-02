import { useId, useRef, useState } from "react";
import { storyCopy } from "@/domains/stories/ui/copy";
import {
  InlineImageField,
  type ImageSelection,
} from "@/domains/stories/ui/inline-image-field";
import type { StudioEditor } from "./use-studio-editor";
import { Field } from "./blocks/shared";
import { say } from "./copy";
import { ProjectFormDialog } from "./project-form-dialog";

export function CharacterDialog({
  editor,
  id,
  onClose,
  onCreated,
}: {
  editor: StudioEditor;
  id?: string | undefined;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const { locale, currentSource, resourceCommand, uploadImage } = editor;
  const source = currentSource.context,
    t = storyCopy(locale);
  const current = source.characters.find((c) => c.id === id);
  const [characterId] = useState(() => id ?? crypto.randomUUID());
  const [name, setName] = useState(current?.displayName ?? "");
  const [bio, setBio] = useState(current?.biography ?? "");
  const [phone, setPhone] = useState(current?.fictionalPhone ?? "");
  const [color, setColor] = useState(current?.color ?? "#386b34");
  const [avatar, setAvatar] = useState(current?.avatarAssetId ?? "");
  const [image, setImage] = useState<ImageSelection>();
  const imageId = useId();
  const upload = useRef<{
    file: File;
    signature: string;
    id: string;
    assetId?: string;
  }>(undefined);
  const photo = say(
    locale,
    "Photo du personnage (facultative)",
    "Character photo (optional)",
  );
  async function save() {
    let assetId = avatar;
    if (image) {
      const signature = JSON.stringify([
        image.label,
        image.altText,
        image.rightsBasis,
        image.source,
      ]);
      if (
        upload.current?.file !== image.file ||
        upload.current.signature !== signature
      )
        upload.current = {
          file: image.file,
          signature,
          id: crypto.randomUUID(),
        };
      const operation = upload.current;
      operation.assetId ??= (await uploadImage(image, operation.id)).id;
      assetId = operation.assetId;
    }
    await resourceCommand({
      type: "character.save",
      character: {
        id: characterId,
        displayName: name.trim(),
        biography: bio,
        fictionalPhone: phone,
        color,
        ...(assetId ? { avatarAssetId: assetId } : {}),
      },
    });
    onCreated?.(characterId);
  }
  return (
    <ProjectFormDialog
      locale={locale}
      title={
        current
          ? say(locale, "Modifier le personnage", "Edit character")
          : t.newCharacter
      }
      onClose={onClose}
      onSave={save}
      disabled={!name.trim()}
      submitLabel={
        current ? t.save : say(locale, "Ajouter le personnage", "Add character")
      }
    >
      <Field label={t.name}>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
      </Field>
      <div className="project-avatar-field">
        <label htmlFor={imageId}>{photo}</label>
        <InlineImageField
          id={imageId}
          locale={locale}
          context={source}
          value={avatar}
          selection={image}
          onChange={setAvatar}
          onSelection={(next) => {
            setImage(
              next && next.file !== image?.file && name.trim()
                ? { ...next, altText: name.trim() }
                : next,
            );
          }}
        />
      </div>
      <details className="project-character-details">
        <summary>
          {say(locale, "Détails du personnage", "Character details")}
        </summary>
        <Field label={t.biography}>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={4000}
          />
        </Field>
        <Field label={t.phone}>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
          />
        </Field>
        <Field label={t.color}>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        </Field>
      </details>
    </ProjectFormDialog>
  );
}
