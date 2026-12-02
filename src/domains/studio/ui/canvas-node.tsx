import { linkedConversation } from "../model/conversation-context";
import { useEffect } from "react";
import { Flag, GripVertical, MessageSquare, Pencil, X } from "lucide-react";
import {
  Handle,
  Position,
  useUpdateNodeInternals,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import type { Locale } from "@/i18n/locales";
import type { DraftBlock } from "@/domains/stories/model/schema";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import type { StudioScene } from "../model/schema";
import { ports } from "../model/commands";
import { BlockFields, type BlockEditing } from "./block-fields";
import { blockContribution } from "./blocks/registry";
import { record } from "./blocks/shared";
import { portLabel } from "./labels";
import { studioCopy } from "./copy";

export type NarrativeNode = Node<
  {
    block: DraftBlock;
    source: StudioScene;
    locale: Locale;
    entry: boolean;
    editing: BlockEditing;
    onEdit: () => void;
  },
  "narrative"
>;

export function NarrativeCanvasNode({
  id,
  data,
  selected,
}: NodeProps<NarrativeNode>) {
  const { block, source, locale, editing } = data;
  const contribution = blockContribution(block.type);
  const Icon = contribution?.icon ?? MessageSquare;
  const output = ports(block);
  const portKey = output.map((p) => p.id).join(",");
  const update = useUpdateNodeInternals();
  const expanded = editing.activeId === id;
  const t = studioCopy(locale);
  const w = studioPreferencesCopy(locale);
  const config = record(block.config);
  const sender =
    typeof config.senderId === "string" &&
    source.context.characters.find((c) => c.id === config.senderId);
  const chat =
    !block.type.startsWith("message.") && block.type !== "choice"
      ? undefined
      : config.conversationId === undefined
        ? linkedConversation(source, source.scene.graph, block.id)
        : source.context.conversations.find(
            (chat) => chat.id === config.conversationId,
          );
  const summary = contribution?.summary(block.config, source, locale);
  useEffect(() => {
    update(id);
  }, [id, portKey, expanded, update]);
  return (
    <div
      className={`narrative-node tone-${contribution?.tone ?? "sage"}`}
      data-selected={selected}
      data-editing={expanded}
      onClick={(event) => {
        // React Flow owns additive selections. A plain click opens exactly one editor.
        if (event.shiftKey || event.ctrlKey || event.metaKey) return;
        event.stopPropagation();
        if (
          !(event.target as Element).closest(
            "button,.studio-block-editor,.react-flow__handle",
          )
        )
          data.onEdit();
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        id="input"
        aria-label={t.target}
      />
      <div className="narrative-node-heading studio-node-drag">
        <span className="canvas-block-symbol">
          <Icon size={17} aria-hidden="true" />
        </span>
        <strong>{contribution?.title(locale) ?? block.type}</strong>
        <GripVertical
          size={14}
          className="studio-node-grip"
          aria-hidden="true"
        />
        <button
          type="button"
          className="studio-node-edit nodrag nopan"
          title={expanded ? t.close : w.edit}
          aria-label={expanded ? t.close : w.edit}
          onClick={(event) => {
            event.stopPropagation();
            if (expanded) editing.onClose();
            else data.onEdit();
          }}
        >
          {expanded ? <X size={15} /> : <Pencil size={14} />}
        </button>
      </div>
      {(data.entry || block.draft) && (
        <div className="canvas-node-status">
          {data.entry && (
            <span className="canvas-entry">
              <Flag size={11} />
              {t.entryBadge}
            </span>
          )}
          {block.draft && (
            <span className="studio-block-state is-incomplete">
              {w.unfinished}
            </span>
          )}
        </div>
      )}
      {!expanded && (sender || summary || chat) && (
        <div className="canvas-node-summary">
          {(sender || chat) && (
            <strong>
              {[sender && sender.displayName, chat?.title]
                .filter(Boolean)
                .join(" · ")}
            </strong>
          )}
          {summary && <p>{summary}</p>}
        </div>
      )}
      {expanded && (
        <div
          className="canvas-node-fields nodrag nopan nowheel"
          onClick={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <BlockFields
            block={block}
            source={source}
            locale={locale}
            editing={editing}
          />
        </div>
      )}
      {output.length > 0 && (
        <div className="narrative-node-ports">
          {output.map((port) => (
            <div key={port.id} className="narrative-node-port">
              <span>{portLabel(block, port.id, locale)}</span>
              <Handle
                type="source"
                position={Position.Right}
                id={port.id}
                aria-label={`${t.output} · ${portLabel(block, port.id, locale)}`}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
