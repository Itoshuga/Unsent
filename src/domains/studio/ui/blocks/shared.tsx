import {
  cloneElement,
  useId,
  type ComponentType,
  type ReactElement,
} from "react";
import type { LucideIcon } from "lucide-react";
import type { JsonValue } from "@/core/shared/json";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../../model/schema";
import { studioCopy } from "../copy";
import type { ImageSelection } from "@/domains/stories/ui/inline-image-field";
import type { DraftAsset } from "@/domains/stories/model/schema";
export type ImageUploadHandler = (
  selection: ImageSelection,
  commandId: string,
) => Promise<DraftAsset>;
export interface BlockEditorProps {
  config: JsonValue;
  onChange: (config: JsonValue) => void;
  source: StudioScene;
  locale: Locale;
  uploadImage?: ImageUploadHandler | undefined;
  onImagePending?: ((pending: boolean) => void) | undefined;
}
export interface BlockContribution {
  type: string;
  icon: LucideIcon;
  tone: string;
  title: (locale: Locale) => string;
  description: (locale: Locale) => string;
  defaults: (source: StudioScene) => JsonValue;
  Editor: ComponentType<BlockEditorProps>;
  summary: (config: unknown, source: StudioScene, locale: Locale) => string;
}
export const record = (value: unknown): Record<string, JsonValue> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, JsonValue>)
    : {};
export const text = (value: JsonValue | undefined) =>
  typeof value === "string" ? value : "";
export const list = (value: JsonValue | undefined): JsonValue[] =>
  Array.isArray(value) ? value : [];
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactElement<{ id?: string; "aria-labelledby"?: string }>;
}) {
  const id = useId();
  return (
    <div className="studio-field">
      <label id={`${id}-label`} htmlFor={id}>
        {label}
      </label>
      {cloneElement(children, { id, "aria-labelledby": `${id}-label` })}
    </div>
  );
}
export function ConversationFields({
  config,
  onChange,
  source,
  locale,
  withSender = false,
  requirePlayer = false,
}: BlockEditorProps & { withSender?: boolean; requirePlayer?: boolean }) {
  const t = studioCopy(locale),
    c = record(config),
    conversations = requirePlayer
      ? source.context.conversations.filter((item) =>
          item.participantIds.includes(
            source.context.settings.playerCharacterId,
          ),
        )
      : source.context.conversations,
    conversation = conversations.find((x) => x.id === c.conversationId);
  return (
    <div className="conversation-fields" data-with-sender={withSender}>
      <Field label={t.conversation}>
        <select
          required
          disabled={!conversations.length}
          value={text(c.conversationId)}
          onChange={(e) => {
            const next = conversations.find((x) => x.id === e.target.value);
            onChange({
              ...c,
              conversationId: e.target.value,
              ...(withSender
                ? {
                    senderId: next?.participantIds.includes(text(c.senderId))
                      ? text(c.senderId)
                      : (next?.participantIds.find(
                          (id) =>
                            id !== source.context.settings.playerCharacterId,
                        ) ??
                        next?.participantIds[0] ??
                        ""),
                  }
                : {}),
            });
          }}
        >
          <option value="">
            {conversations.length
              ? t.choose
              : locale === "fr"
                ? "Aucune conversation"
                : "No conversations"}
          </option>
          {conversations.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
      </Field>
      {withSender && (
        <Field label={t.sender}>
          <select
            required
            disabled={!conversation}
            value={text(c.senderId)}
            onChange={(e) => onChange({ ...c, senderId: e.target.value })}
          >
            <option value="">{t.choose}</option>
            {source.context.characters
              .filter((x) => conversation?.participantIds.includes(x.id))
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.displayName}
                </option>
              ))}
          </select>
        </Field>
      )}
    </div>
  );
}
