import { useState } from "react";
import { UserRoundPlus } from "lucide-react";
import { storyCopy } from "@/domains/stories/ui/copy";
import type { StudioEditor } from "./use-studio-editor";
import { CharacterDirectory } from "./resource-directory";
import { CharacterDialog } from "./character-dialog";
import { ProjectFormDialog } from "./project-form-dialog";
import { Field } from "./blocks/shared";
import { say } from "./copy";

export function ConversationDialog({
  editor,
  id,
  onClose,
}: {
  editor: StudioEditor;
  id?: string | undefined;
  onClose: () => void;
}) {
  const { locale, currentSource, resourceCommand } = editor;
  const source = currentSource.context,
    t = storyCopy(locale);
  const current = source.conversations.find((chat) => chat.id === id);
  const [chatId] = useState(() => id ?? crypto.randomUUID());
  const [title, setTitle] = useState(current?.title ?? "");
  const [kind, setKind] = useState<"private" | "group">(
    current?.kind ?? "private",
  );
  const [members, setMembers] = useState<string[]>(() =>
    current
      ? [...current.participantIds]
      : source.characters.length === 2
        ? source.characters.map((c) => c.id)
        : [source.settings.playerCharacterId],
  );
  const [creating, setCreating] = useState(false);
  const limit = kind === "private" ? 2 : 100;
  const valid =
    !!title.trim() && members.length >= 2 && members.length <= limit;
  return (
    <>
      <ProjectFormDialog
        locale={locale}
        title={
          current
            ? say(locale, "Modifier la conversation", "Edit conversation")
            : t.newConversation
        }
        onClose={onClose}
        disabled={!valid}
        submitLabel={
          current
            ? t.save
            : say(locale, "Ajouter la conversation", "Add conversation")
        }
        onSave={async () => {
          await resourceCommand({
            type: "conversation.save",
            conversation: {
              id: chatId,
              title: title.trim(),
              kind,
              participantIds: members,
            },
          });
        }}
      >
        <div className="resource-conversation-meta">
          <Field label={t.titleField}>
            <input
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label={t.kind}>
            <select
              value={kind}
              onChange={(e) =>
                setKind(e.target.value === "group" ? "group" : "private")
              }
            >
              <option value="private">{t.private}</option>
              <option value="group">{t.group}</option>
            </select>
          </Field>
        </div>
        <fieldset className="resource-member-picker">
          <legend>
            {t.participants}{" "}
            <span>
              {kind === "private" ? `${members.length} / 2` : members.length}
            </span>
          </legend>
          <CharacterDirectory
            source={source}
            locale={locale}
            selection={members}
            limit={limit}
            onToggle={(id) =>
              setMembers((prev) =>
                prev.includes(id)
                  ? prev.filter((i) => i !== id)
                  : [...prev, id],
              )
            }
          />
          {members.length < 2 || members.length > limit ? (
            <p className="studio-hint">{t.conversationHint}</p>
          ) : null}
        </fieldset>
        <button
          type="button"
          className="studio-text-button"
          onClick={() => setCreating(true)}
        >
          <UserRoundPlus size={16} />
          {t.newCharacter}
        </button>
      </ProjectFormDialog>
      {creating && (
        <CharacterDialog
          editor={editor}
          onClose={() => setCreating(false)}
          onCreated={(id) =>
            setMembers((old) => (old.length < limit ? [...old, id] : old))
          }
        />
      )}
    </>
  );
}
