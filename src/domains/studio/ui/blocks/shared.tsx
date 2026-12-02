import {
  cloneElement,
  useId,
  type ComponentType,
  type ReactElement,
} from "react";
import type { LucideIcon } from "lucide-react";
import type { JsonValue } from "@/core/shared/json";
import { conversationScope } from "@/core/story/conversation-flow";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../../model/schema";
import { say, studioCopy } from "../copy";
import {
  defaultSender,
  linkedConversation,
} from "../../model/conversation-context";
import type { ImageSelection } from "@/domains/stories/ui/inline-image-field";
import type { DraftAsset } from "@/domains/stories/model/schema";
export type ImageUploadHandler = (
  selection: ImageSelection,
  commandId: string,
) => Promise<DraftAsset>;
export interface BlockEditorProps {
  blockId?: string;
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
  defaults: (
    source: StudioScene,
    linked?: StudioScene["context"]["conversations"][number],
    follow?: boolean,
  ) => JsonValue;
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
// A colon cannot occur in a story identifier.
export const linkedConversationOption = ":linked";
export function linkedOptionLabel(locale: Locale, title?: string) {
  const label = say(locale, "Fil connecté", "Connected conversation");
  return title ? `${label} · ${title}` : label;
}
export function ConversationFields({
  config,
  onChange,
  source,
  locale,
  blockId,
  withSender = false,
  requirePlayer = false,
  opener = false,
}: BlockEditorProps & {
  withSender?: boolean;
  requirePlayer?: boolean;
  opener?: boolean;
}) {
  const t = studioCopy(locale);
  const c = record(config);
  const playerId = source.context.settings.playerCharacterId;
  const conversations = source.context.conversations.filter(
    (item) => !requirePlayer || item.participantIds.includes(playerId),
  );
  const linked =
    !opener && blockId
      ? linkedConversation(source, source.scene.graph, blockId)
      : undefined;
  const inherits = !opener && c.conversationId === undefined;
  const conversation = inherits
    ? linked
    : conversations.find((chat) => chat.id === c.conversationId);
  const offerInheritance =
    !opener &&
    (inherits ||
      source.scene.graph.blocks.some(
        (block) => block.type === "conversation.start",
      ));
  const unresolvedPaths =
    inherits && !linked && blockId
      ? conversationScope(source.scene.graph, blockId, source.incomingBlockIds)
          .conversationIds.length > 0
      : false;
  const value = inherits ? linkedConversationOption : text(c.conversationId);

  function choose(value: string) {
    const follow = value === linkedConversationOption;
    const next = follow
      ? linked
      : conversations.find((chat) => chat.id === value);
    const config = { ...c };
    if (follow) delete config.conversationId;
    else config.conversationId = value;
    if (withSender)
      config.senderId = defaultSender(next, playerId, text(c.senderId));
    onChange(config);
  }
  return (
    <>
      <div className="conversation-fields" data-with-sender={withSender}>
        <Field label={t.conversation}>
          <select
            required
            disabled={!conversations.length && !offerInheritance}
            value={value}
            onChange={(event) => choose(event.target.value)}
          >
            {(!offerInheritance || !value) && (
              <option value="">
                {conversations.length
                  ? t.choose
                  : say(locale, "Aucune conversation", "No conversations")}
              </option>
            )}
            {offerInheritance && (
              <option value={linkedConversationOption}>
                {linkedOptionLabel(locale, linked?.title)}
              </option>
            )}
            {conversations.map((chat) => (
              <option key={chat.id} value={chat.id}>
                {chat.title}
              </option>
            ))}
          </select>
        </Field>
        {withSender && (
          <Field label={t.sender}>
            <select
              required
              disabled={!conversation}
              value={
                conversation?.participantIds.includes(text(c.senderId))
                  ? text(c.senderId)
                  : ""
              }
              onChange={(event) =>
                onChange({ ...c, senderId: event.target.value })
              }
            >
              <option value="">{t.choose}</option>
              {source.context.characters
                .filter((person) =>
                  conversation?.participantIds.includes(person.id),
                )
                .map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.displayName}
                  </option>
                ))}
            </select>
          </Field>
        )}
      </div>
      {inherits && !linked && (
        <p className="studio-hint">
          {unresolvedPaths
            ? say(
                locale,
                "Les chemins qui arrivent ici peuvent utiliser des fils différents. Choisissez une conversation ou placez un bloc Début de conversation juste avant ce bloc.",
                "The incoming paths can use different conversations. Select one here or place a Start conversation block directly before this block.",
              )
            : say(
                locale,
                "Reliez un bloc Début de conversation à ce chemin ou choisissez une conversation ici.",
                "Connect a Start conversation block to this path or select a conversation here.",
              )}
        </p>
      )}
      {inherits &&
        withSender &&
        linked &&
        text(c.senderId) &&
        !linked.participantIds.includes(text(c.senderId)) && (
          <p className="studio-hint">
            {say(
              locale,
              `Choisissez un expéditeur parmi les participants de « ${linked.title} ».`,
              `Choose a sender from the participants in “${linked.title}”.`,
            )}
          </p>
        )}
      {inherits &&
        requirePlayer &&
        linked &&
        !linked.participantIds.includes(playerId) && (
          <p className="studio-hint">
            {say(
              locale,
              "Pour ce choix, utilisez une conversation à laquelle le joueur participe.",
              "Use a conversation that includes the player for this choice.",
            )}
          </p>
        )}
    </>
  );
}
