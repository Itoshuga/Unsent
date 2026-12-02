import { useMemo } from "react";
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
    block.type.startsWith("message.") || block.type === "choice";
  return (
    <form
      className="studio-block-editor studio-properties nodrag nopan nowheel"
      onSubmit={(event) => event.preventDefault()}
      onFocusCapture={editing.onFocus}
    >
      {communication && (
        <div className="studio-block-resource-hint">
          {!source.context.conversations.length && (
            <p>{t.missingConversation}</p>
          )}
          <button
            type="button"
            className="studio-text-button"
            onClick={editing.openResources}
          >
            {t.manageConversations}
          </button>
        </div>
      )}
      {block.type === "variable.set" && !source.context.variables.length && (
        <p className="studio-block-resource-hint">
          {t.missingVariable}{" "}
          <Link
            href={`/${locale}/stories/${source.context.storyId}?view=variables`}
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
          config={config}
          onChange={(value) => editing.onChange(block.id, value)}
          source={source}
          locale={locale}
          uploadImage={editing.uploadImage}
          onImagePending={editing.onImagePending}
        />
      </fieldset>
      <p className="studio-hint studio-block-save-hint">
        {block.draft ? t.configHint : t.hint}
      </p>
    </form>
  );
}
