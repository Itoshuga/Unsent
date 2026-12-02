import { useRef, useState } from "react";
import { Check, MessagesSquare, UserRound } from "lucide-react";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { storyCopy } from "@/domains/stories/ui/copy";
import { say } from "./copy";
import { CharacterDirectory, CharacterForm } from "./resource-directory";
import { ResourceConversations } from "./resource-conversations";
import { StudioDialog } from "./studio-dialog";
import type { StudioEditor } from "./use-studio-editor";
import type { StudioResourceCommand } from "./resource-commands";
import "./resource-directory.css";

export type ResourceTab = "characters" | "conversations";
type ResourceEditor = Pick<
  StudioEditor,
  "locale" | "currentSource" | "resourceCommand" | "closeResources"
>;

export function StudioResourcesDialog({
  editor,
  initialTab = "conversations",
}: {
  editor: ResourceEditor;
  initialTab?: ResourceTab;
}) {
  const { locale, resourceCommand } = editor;
  const source = editor.currentSource.context;
  const t = storyCopy(locale);
  const [tab, setTab] = useState(initialTab);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const characterId = useRef<string | null>(null);
  const characterForm = { locale, name, onChange: setName, busy };
  function resetFeedback() {
    setError("");
    setNotice("");
  }
  async function save(command: StudioResourceCommand, message: string) {
    if (busy) return false;
    setBusy(true);
    resetFeedback();
    try {
      await resourceCommand(command);
      setNotice(message);
      return true;
    } catch (e) {
      setError(
        e instanceof Error && Object.hasOwn(t.errors, e.message)
          ? t.errors[e.message as keyof typeof t.errors]
          : t.errors.unavailable,
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function createCharacter() {
    if (!name.trim() || busy) return;
    const id = (characterId.current ??= crypto.randomUUID());
    const added = await save(
      {
        type: "character.save",
        character: {
          id,
          displayName: name.trim(),
          biography: "",
          fictionalPhone: "",
          color: "#386b34",
        },
      },
      say(
        locale,
        "Personnage ajouté à l’histoire.",
        "Character added to your story.",
      ),
    );
    if (added) {
      characterId.current = null;
      setName("");
      return id;
    }
  }
  return (
    <StudioDialog
      locale={locale}
      title={studioPreferencesCopy(locale).resources}
      onClose={editor.closeResources}
      busy={busy}
      focusHeading
    >
      <div className="resource-directory">
        <div
          className="resource-switch"
          role="group"
          aria-label={say(
            locale,
            "Ressources de l’histoire",
            "Story resources",
          )}
        >
          {(["characters", "conversations"] as const).map((id) => {
            const Icon = id === "characters" ? UserRound : MessagesSquare;
            return (
              <button
                type="button"
                key={id}
                disabled={busy}
                aria-pressed={tab === id}
                onClick={() => {
                  setTab(id);
                  resetFeedback();
                }}
              >
                <Icon size={16} aria-hidden="true" />
                {t[id]}
              </button>
            );
          })}
        </div>
        {tab === "characters" && (
          <>
            <section className="resource-group">
              <h3>{t.newCharacter}</h3>
              <CharacterForm
                {...characterForm}
                onSubmit={() => void createCharacter()}
              />
            </section>
            <section className="resource-group">
              <h3>
                {t.characters} <span>{source.characters.length}</span>
              </h3>
              <CharacterDirectory source={source} locale={locale} />
            </section>
          </>
        )}
        <ResourceConversations
          active={tab === "conversations"}
          source={source}
          locale={locale}
          characterForm={characterForm}
          createCharacter={createCharacter}
          save={save}
          resetFeedback={resetFeedback}
        />
        {error && (
          <p role="alert" className="studio-notice">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="resource-feedback">
            <Check size={16} aria-hidden="true" />
            {notice}
          </p>
        )}
      </div>
    </StudioDialog>
  );
}
