import { useMemo } from "react";
import { UsersRound } from "lucide-react";
import { say } from "./copy";
import { availableVariables } from "./blocks/operands";
import Link from "next/link";
import type { JsonValue } from "@/core/shared/json";
import type { DraftBlock } from "@/domains/stories/model/schema";
import type { StudioScene } from "../model/schema";
import type { Locale } from "@/i18n/locales";
import type { ImageUploadHandler } from "./blocks/shared";
import { blockContribution } from "./blocks/registry";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
export interface BlockEditing {
  activeId: string | null;
  onClose: () => void;
  onChange: (id: string, value: JsonValue) => void;
  onFocus: () => void;
  onImagePending: (pending: boolean) => void;
  uploadImage: ImageUploadHandler;
  importingImage: boolean;
  openResources: () => void;
  canNavigate?: () => boolean;
}
export function BlockFields({
  block,
  source,
  locale,
  editing,
}: {
  block: DraftBlock;
  source: StudioScene;
  locale: Locale;
  editing: BlockEditing;
}) {
  const contribution = blockContribution(block.type),
    t = studioPreferencesCopy(locale);
  const config = useMemo(
    () => JSON.parse(JSON.stringify(block.config)) as JsonValue,
    [block.config],
  );
  if (!contribution) return null;
  const Editor = contribution.Editor;
  const communication =
    block.type.startsWith("message.") ||
    block.type === "choice" ||
    block.type === "conversation.start";
  const missingPlayerConversation =
    block.type === "choice" &&
    !source.context.conversations.some((c) =>
      c.participantIds.includes(source.context.settings.playerCharacterId),
    );
  return (
    <form
      className="studio-block-editor studio-properties nodrag nopan nowheel"
      onSubmit={(event) => event.preventDefault()}
      onFocusCapture={editing.onFocus}
    >
      {block.type === "variable.set" && !availableVariables(source).length && (
        <p className="studio-block-resource-hint">
          {t.missingVariable}{" "}
          <Link
            href={`/${locale}/stories/${source.context.storyId}?view=variables`}
            onNavigate={(event) => {
              if (editing.canNavigate?.() === false) event.preventDefault();
            }}
          >
            {t.manageVariables}
          </Link>
        </p>
      )}
      <fieldset
        className="studio-editor-fields"
        disabled={editing.importingImage}
      >
        <Editor
          blockId={block.id}
          config={config}
          onChange={(value) => editing.onChange(block.id, value)}
          source={source}
          locale={locale}
          uploadImage={editing.uploadImage}
          onImagePending={editing.onImagePending}
        />
      </fieldset>
      {communication && (
        <div className="studio-block-resource-hint">
          {missingPlayerConversation ? (
            <p>
              {say(
                locale,
                "Le joueur doit participer à la conversation pour pouvoir y répondre.",
                "Choose a conversation that includes the player so they can reply.",
              )}
            </p>
          ) : (
            !source.context.conversations.length && (
              <p>{t.missingConversation}</p>
            )
          )}
          <button
            type="button"
            className="studio-text-button"
            onClick={editing.openResources}
          >
            <UsersRound size={15} aria-hidden="true" />
            {t.newConversation}
          </button>
        </div>
      )}
    </form>
  );
}
