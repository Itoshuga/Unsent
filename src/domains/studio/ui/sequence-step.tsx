import { linkedConversation } from "../model/conversation-context";
import { useLayoutEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Flag,
  MessageSquare,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import type { DraftBlock } from "@/domains/stories/model/schema";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../model/schema";
import { blockContribution } from "./blocks/registry";
import { record } from "./blocks/shared";
import { BlockFields, type BlockEditing } from "./block-fields";
import { BlockDropZone, type InsertionTarget } from "./block-drop-zone";
import { studioCopy } from "./copy";
import { sequenceCopy } from "./sequence-copy";
import { blockLabel } from "./labels";

type StepProps = {
  block: DraftBlock;
  source: StudioScene;
  locale: Locale;
  number: number;
  first: boolean;
  entry: boolean;
  selected: boolean;
  organizing: boolean;
  editing: BlockEditing;
  portId: string | undefined;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (direction: "up" | "down") => void;
  onEdit: () => void;
  onToggleSelection: () => void;
  onInsert: () => void;
  onDrop: (type: string, target?: InsertionTarget) => void;
};

export function SequenceStep(props: StepProps) {
  const {
    block,
    source,
    locale,
    number,
    entry,
    selected,
    organizing,
    editing,
  } = props;
  const t = studioCopy(locale);
  const s = sequenceCopy(locale);
  const expanded = !organizing && editing.activeId === block.id;
  const cardTrigger = useRef<HTMLButtonElement>(null);
  const closeTrigger = useRef<HTMLButtonElement>(null);
  const keyboardEdit = useRef(false);
  useLayoutEffect(() => {
    if (!keyboardEdit.current) return;
    (expanded ? closeTrigger : cardTrigger).current?.focus({
      preventScroll: true,
    });
    keyboardEdit.current = false;
  }, [expanded]);
  const definition = blockContribution(block.type);
  const Icon = definition?.icon ?? MessageSquare;
  const config = record(block.config);
  const sender = source.context.characters.find(
    (person) => person.id === config.senderId,
  );
  const conversation =
    config.conversationId === undefined &&
    (block.type.startsWith("message.") || block.type === "choice")
      ? linkedConversation(source, source.scene.graph, block.id)
      : source.context.conversations.find(
          (chat) => chat.id === config.conversationId,
        );
  const typeName = definition?.title(locale) ?? block.type;
  const label = blockLabel(block, source, locale);
  const summary = definition?.summary(config, source, locale);
  const metadata = (
    <span className="sequence-step-meta">
      <span className="sequence-step-number">
        {String(number).padStart(2, "0")}
      </span>
      <span>{typeName}</span>
      {entry && (
        <span className="sequence-entry">
          <Flag size={11} /> {t.entryBadge}
        </span>
      )}
      {block.draft && <span className="sequence-pending">{s.unfinished}</span>}
    </span>
  );
  return (
    <li
      className={`sequence-card tone-${definition?.tone ?? "sage"}`}
      data-step-id={block.id}
      data-selected={selected}
    >
      <div className="sequence-rail">
        {organizing ? (
          <label className="sequence-selection-check">
            <input
              type="checkbox"
              checked={selected}
              aria-label={`${t.select} · ${label}`}
              onChange={props.onToggleSelection}
            />
            <Check size={16} aria-hidden="true" />
          </label>
        ) : (
          <span className="sequence-step-icon">
            <Icon size={18} aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="sequence-card-body">
        {props.first && (
          <BlockDropZone
            locale={locale}
            target={{ before: { blockId: block.id } }}
            onDrop={props.onDrop}
          />
        )}
        {!expanded && (
          <button
            type="button"
            className="sequence-card-select"
            ref={cardTrigger}
            aria-pressed={selected}
            onClick={(event) => {
              if (organizing) return props.onToggleSelection();
              keyboardEdit.current = event.detail === 0;
              props.onEdit();
            }}
          >
            {metadata}
            {(sender || (conversation && block.type === "choice")) && (
              <span className="sequence-speaker">
                {sender && <strong>{sender.displayName}</strong>}
                {conversation && <span>{conversation.title}</span>}
              </span>
            )}
            <span className="sequence-content">
              {summary || s.configureStep}
            </span>
            {!organizing && (
              <span className="sequence-edit-affordance">
                <Pencil size={14} aria-hidden="true" />
                <span>{s.edit}</span>
              </span>
            )}
          </button>
        )}
        {expanded && (
          <div className="sequence-inline-editor">
            <div className="sequence-editor-heading">
              {metadata}
              <button
                type="button"
                ref={closeTrigger}
                className="studio-icon"
                aria-label={t.close}
                onClick={(event) => {
                  keyboardEdit.current = event.detail === 0;
                  editing.onClose();
                }}
              >
                <X size={16} />
              </button>
            </div>
            <BlockFields
              block={block}
              source={source}
              locale={locale}
              editing={editing}
            />
          </div>
        )}
        {(organizing || props.portId) && (
          <div className="sequence-card-tools">
            {organizing && (
              <>
                <button
                  type="button"
                  className="studio-text-button"
                  disabled={!props.canMoveUp}
                  aria-label={`${t.up} · ${label}`}
                  onClick={() => props.onMove("up")}
                >
                  <ArrowUp size={16} />
                  {t.up}
                </button>
                <button
                  type="button"
                  className="studio-text-button"
                  disabled={!props.canMoveDown}
                  aria-label={`${t.down} · ${label}`}
                  onClick={() => props.onMove("down")}
                >
                  <ArrowDown size={16} />
                  {t.down}
                </button>
              </>
            )}
            {props.portId && (
              <button
                type="button"
                className="studio-text-button sequence-insert"
                onClick={props.onInsert}
              >
                <Plus size={14} />
                {t.insertAfter}
              </button>
            )}
          </div>
        )}
      </div>
      {props.portId && (
        <BlockDropZone
          locale={locale}
          target={{ after: { blockId: block.id, portId: props.portId } }}
          onDrop={props.onDrop}
        />
      )}
    </li>
  );
}
