import { useState, useRef } from "react";
import { StudioDialog } from "./studio-dialog";
import type { StudioEditor } from "./use-studio-editor";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { storyCopy } from "@/domains/stories/ui/copy";
import { say } from "./copy";
import { Field } from "./blocks/shared";
export function StudioResourcesDialog({ editor }: { editor: StudioEditor }) {
  const { locale, currentSource, resourceCommand } = editor,
    t = studioPreferencesCopy(locale),
    common = storyCopy(locale),
    source = currentSource.context;
  const [name, setName] = useState(""),
    [title, setTitle] = useState(""),
    [kind, setKind] = useState<"private" | "group">("private"),
    [participants, setParticipants] = useState<string[]>([
      source.settings.playerCharacterId,
    ]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const characterId = useRef<string>(crypto.randomUUID()),
    conversationId = useRef<string>(crypto.randomUUID());
  const report = (e: unknown) =>
    setError(
      e instanceof Error && Object.hasOwn(common.errors, e.message)
        ? common.errors[e.message as keyof typeof common.errors]
        : common.errors.unavailable,
    );
  async function addCharacter() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await resourceCommand({
        type: "character.save",
        character: {
          id: characterId.current,
          displayName: name.trim(),
          biography: "",
          fictionalPhone: "",
          color: "#386b34",
        },
      });
      setParticipants((prev) =>
        prev.length === 1 ? [...prev, characterId.current] : prev,
      );
      characterId.current = crypto.randomUUID();
      setName("");
      setNotice(
        say(
          locale,
          "Personnage ajouté à l’histoire.",
          "Character added to your story.",
        ),
      );
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  async function addConversation() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await resourceCommand({
        type: "conversation.save",
        conversation: {
          id: conversationId.current,
          title: title.trim(),
          kind,
          participantIds: participants,
        },
      });
      conversationId.current = crypto.randomUUID();
      setTitle("");
      setNotice(
        say(
          locale,
          "Conversation ajoutée. Vous pouvez maintenant la choisir dans vos blocs.",
          "Conversation added. You can now select it in your blocks.",
        ),
      );
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <StudioDialog
      locale={locale}
      title={t.resources}
      onClose={editor.closeResources}
      busy={busy}
    >
      <p className="studio-hint">
        {say(
          locale,
          "Les expéditeurs disponibles dans un message sont les participants de sa conversation.",
          "Available message senders are the participants of its conversation.",
        )}
      </p>
      {error && (
        <p role="alert" className="studio-notice">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="studio-resource-notice">
          {notice}
        </p>
      )}
      <section className="studio-resource-section">
        <h3>{common.characters}</h3>
        <div className="studio-resource-people">
          {source.characters.map((c) => (
            <span key={c.id}>{c.displayName}</span>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void addCharacter();
          }}
          className="studio-resource-form"
        >
          <fieldset disabled={busy}>
            <Field label={common.name}>
              <input
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
          </fieldset>
          <button
            type="submit"
            className="studio-secondary"
            disabled={busy || !name.trim()}
          >
            {say(locale, "Ajouter le personnage", "Add character")}
          </button>
        </form>
      </section>
      <section className="studio-resource-section">
        <h3>{common.newConversation}</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void addConversation();
          }}
          className="studio-resource-form"
        >
          <fieldset className="studio-editor-fields" disabled={busy}>
            <Field label={common.titleField}>
              <input
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>
            <Field label={common.kind}>
              <select
                value={kind}
                onChange={(e) =>
                  setKind(e.target.value === "group" ? "group" : "private")
                }
              >
                <option value="private">{common.private}</option>
                <option value="group">{common.group}</option>
              </select>
            </Field>
            <fieldset className="studio-resource-participants">
              <legend>{common.participants}</legend>
              {source.characters.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={participants.includes(c.id)}
                    onChange={(e) =>
                      setParticipants((prev) =>
                        e.target.checked
                          ? [...prev, c.id]
                          : prev.filter((id) => id !== c.id),
                      )
                    }
                  />
                  {c.displayName}
                </label>
              ))}
            </fieldset>
            <p className="studio-hint">
              {say(
                locale,
                "Choisissez deux participants pour une conversation privée, ou au moins deux pour un groupe.",
                "Choose two participants for a private conversation, or at least two for a group.",
              )}
            </p>
          </fieldset>
          <button
            className="studio-primary"
            type="submit"
            disabled={
              busy ||
              !title.trim() ||
              (kind === "private"
                ? participants.length !== 2
                : participants.length < 2)
            }
          >
            {say(locale, "Ajouter la conversation", "Add conversation")}
          </button>
        </form>
      </section>
      {!!source.conversations.length && (
        <section className="studio-resource-section">
          <h3>{common.conversations}</h3>
          <ul className="studio-resource-conversations">
            {source.conversations.map((c) => (
              <li key={c.id}>
                <strong>{c.title}</strong>
                <span>
                  {c.participantIds
                    .map(
                      (id) =>
                        source.characters.find((p) => p.id === id)?.displayName,
                    )
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </StudioDialog>
  );
}
