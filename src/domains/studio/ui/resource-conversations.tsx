import { useId, useRef, useState, type ComponentProps } from "react";
import { ArrowLeft, Plus, UserRoundPlus } from "lucide-react";
import { storyCopy } from "@/domains/stories/ui/copy";
import type { Locale } from "@/i18n/locales";
import type { StudioContext } from "../model/schema";
import { Field } from "./blocks/shared";
import { say } from "./copy";
import {
  CharacterDirectory,
  CharacterForm,
  ConversationDirectory,
} from "./resource-directory";
import type { StudioResourceCommand } from "./resource-commands";

type Conversation = Extract<
  StudioResourceCommand,
  { type: "conversation.save" }
>["conversation"];

export function ResourceConversations({
  active,
  source,
  locale,
  characterForm,
  createCharacter,
  save,
  resetFeedback,
}: {
  active: boolean;
  source: StudioContext;
  locale: Locale;
  characterForm: Omit<ComponentProps<typeof CharacterForm>, "onSubmit">;
  createCharacter: () => Promise<string | undefined>;
  save: (command: StudioResourceCommand, notice: string) => Promise<boolean>;
  resetFeedback: () => void;
}) {
  const t = storyCopy(locale),
    busy = characterForm.busy;
  const titleField = useRef<HTMLInputElement>(null);
  const participantButton = useRef<HTMLButtonElement>(null);
  const characterInput = useRef<HTMLDivElement>(null);
  const conversationForm = useId();
  const [composing, setComposing] = useState(!source.conversations.length);
  const [addingParticipant, setAddingParticipant] = useState(
    source.characters.length < 2,
  );
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"private" | "group">("private");
  const defaultMembers = () =>
    source.characters.length === 2
      ? source.characters.map((person) => person.id)
      : [source.settings.playerCharacterId];
  const [participants, setParticipants] = useState<string[]>(defaultMembers);
  const conversationId = useRef<string | null>(null);
  const participantLimit = kind === "private" ? 2 : 100;
  const validConversation =
    !!title.trim() &&
    participants.length >= 2 &&
    participants.length <= participantLimit;
  async function addParticipant() {
    const id = await createCharacter();
    if (!id) return;
    setParticipants((members) =>
      members.length < participantLimit && !members.includes(id)
        ? [...members, id]
        : members,
    );
    setAddingParticipant(false);
    requestAnimationFrame(() =>
      (title.trim() ? participantButton.current : titleField.current)?.focus(),
    );
  }
  async function addConversation() {
    if (!validConversation || busy) return;
    const conversation: Conversation = {
      id: (conversationId.current ??= crypto.randomUUID()),
      title: title.trim(),
      kind,
      participantIds: participants,
    };
    if (
      await save(
        { type: "conversation.save", conversation },
        say(
          locale,
          "Conversation ajoutée à l’histoire.",
          "Conversation added to your story.",
        ),
      )
    ) {
      conversationId.current = null;
      setTitle("");
      setKind("private");
      setParticipants(defaultMembers());
      setComposing(false);
      setAddingParticipant(false);
    }
  }
  if (!active) return null;
  return composing ? (
    <section className="resource-group">
      <div className="resource-group-heading">
        <h3>{t.newConversation}</h3>
        {!!source.conversations.length && (
          <button
            className="studio-text-button"
            type="button"
            disabled={busy}
            onClick={() => {
              setComposing(false);
              resetFeedback();
            }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            {say(locale, "Voir la liste", "View list")}
          </button>
        )}
      </div>
      <form
        id={conversationForm}
        onSubmit={(e) => {
          e.preventDefault();
          void addConversation();
        }}
      >
        <fieldset className="resource-conversation-fields" disabled={busy}>
          <div className="resource-conversation-meta">
            <Field label={t.titleField}>
              <input
                ref={titleField}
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
                {kind === "private"
                  ? `${participants.length} / 2`
                  : participants.length}
              </span>
            </legend>
            <CharacterDirectory
              source={source}
              locale={locale}
              selection={participants}
              limit={participantLimit}
              onToggle={(id) =>
                setParticipants((members) =>
                  members.includes(id)
                    ? members.filter((member) => member !== id)
                    : [...members, id],
                )
              }
            />
            {participants.length > participantLimit && (
              <p className="studio-hint">
                {say(
                  locale,
                  "Gardez deux participants pour une conversation privée.",
                  "Keep two participants for a private conversation.",
                )}
              </p>
            )}
            {kind === "group" && participants.length < 2 && (
              <p className="studio-hint">
                {say(
                  locale,
                  "Sélectionnez au moins deux participants.",
                  "Select at least two participants.",
                )}
              </p>
            )}
          </fieldset>
        </fieldset>
      </form>
      {addingParticipant ? (
        <div ref={characterInput} className="resource-new-participant">
          <h4>{t.newCharacter}</h4>
          <CharacterForm
            {...characterForm}
            onSubmit={() => void addParticipant()}
          />
        </div>
      ) : (
        <button
          className="studio-text-button resource-add-person"
          ref={participantButton}
          disabled={busy}
          type="button"
          onClick={() => {
            setAddingParticipant(true);
            requestAnimationFrame(() =>
              characterInput.current?.querySelector("input")?.focus(),
            );
          }}
        >
          <UserRoundPlus size={16} aria-hidden="true" />
          {t.newCharacter}
        </button>
      )}
      <div className="resource-form-actions">
        <button
          className="studio-primary"
          type="submit"
          form={conversationForm}
          disabled={busy || !validConversation}
        >
          <Plus size={16} aria-hidden="true" />
          {say(locale, "Ajouter la conversation", "Add conversation")}
        </button>
      </div>
    </section>
  ) : (
    <section className="resource-group">
      <div className="resource-group-heading">
        <h3>
          {t.conversations} <span>{source.conversations.length}</span>
        </h3>
        <button
          className="studio-primary"
          type="button"
          onClick={() => {
            resetFeedback();
            setComposing(true);
            requestAnimationFrame(() => titleField.current?.focus());
          }}
        >
          <Plus size={16} aria-hidden="true" />
          {t.newConversation}
        </button>
      </div>
      <ConversationDirectory source={source} locale={locale} />
    </section>
  );
}
