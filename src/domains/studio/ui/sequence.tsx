import { BlockFields, type BlockEditing } from "./block-fields";
import { BlockDropZone, type InsertionTarget } from "./block-drop-zone";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { Fragment, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Plus,
  ChevronLeft,
  Flag,
  MessageSquare,
  X,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { SceneDocument, StudioScene } from "../model/schema";
import { ports, type StudioCommand } from "../model/commands";
import { sequencePath } from "../model/projection";
import { studioCopy } from "./copy";
import { blockContribution } from "./blocks/registry";
import { blockLabel, portLabel } from "./labels";
import { BlockSelect } from "./block-select";
import { record } from "./blocks/shared";
export function SequenceEditor({
  document,
  source,
  locale,
  selection,
  trail,
  onPath,
  onSelect,
  onCommand,
  onInsert,
  onAdd,
  editing,
  onDrop,
}: {
  document: SceneDocument;
  source: StudioScene;
  locale: Locale;
  selection: readonly string[];
  trail: readonly string[];
  onPath: (path: readonly string[]) => void;
  onSelect: (ids: string[]) => void;
  onCommand: (command: StudioCommand) => void;
  onInsert: (blockId: string, port: string) => void;
  onAdd: () => void;
  editing: BlockEditing;
  onDrop: (type: string, target?: InsertionTarget) => void;
}) {
  const w = studioPreferencesCopy(locale);
  const t = studioCopy(locale),
    start = trail.at(-1) ?? document.graph.entryBlockId,
    path = sequencePath(document.graph, start),
    nodes = new Map(document.graph.blocks.map((b) => [b.id, b])),
    [page, setPage] = useState(0),
    lastPage = Math.max(0, Math.ceil(path.ids.length / 50) - 1),
    activePage = Math.min(page, lastPage),
    visible = path.ids.slice(activePage * 50, activePage * 50 + 50),
    last = nodes.get(path.ids.at(-1) ?? "");
  function follow(id: string) {
    onPath([...trail, id]);
    setPage(0);
    onSelect([id]);
  }
  if (!document.graph.blocks.length)
    return (
      <section
        className="studio-empty"
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDrop={(e) => {
          e.preventDefault();
          const type = e.dataTransfer.getData("application/unsent-block");
          if (type) onDrop(type);
        }}
      >
        <span className="studio-empty-mark">
          <MessageSquare size={34} strokeWidth={1} />
        </span>
        <p className="studio-overline">01 / {t.scene}</p>
        <h2>{t.empty}</h2>
        <p>{t.emptyHint}</p>
        <button className="studio-primary" onClick={onAdd}>
          <Plus size={16} />
          {t.add}
        </button>
      </section>
    );
  return (
    <div className="studio-sequence">
      <div className="sequence-heading">
        <div>
          <p className="studio-overline">{t.path}</p>
          <h2>{source.scene.title}</h2>
        </div>
        {trail.length > 0 && (
          <button
            className="studio-text-button"
            onClick={() => {
              onPath(trail.slice(0, -1));
              setPage(0);
            }}
          >
            <ChevronLeft size={16} />
            {t.previousPath}
          </button>
        )}
      </div>
      <BlockSelect
        locale={locale}
        label={t.allBlocks}
        value=""
        options={document.graph.blocks.map((b) => ({
          id: b.id,
          label: blockLabel(b, source, locale),
        }))}
        onChange={(id) => {
          if (id) follow(id);
        }}
      />
      {!start && <p className="studio-notice">{t.requiredEntry}</p>}
      <ol className="sequence-list" start={activePage * 50 + 1}>
        {visible.map((id, i) => {
          const block = nodes.get(id)!,
            contribution = blockContribution(block.type),
            Icon = contribution?.icon ?? MessageSquare,
            c = record(block.config),
            sender = source.context.characters.find((x) => x.id === c.senderId);
          return (
            <Fragment key={id}>
              <li
                className={`sequence-card tone-${contribution?.tone ?? "sage"}`}
                data-selected={selection.includes(id)}
              >
                <div className="sequence-gutter">
                  <span>
                    {String(activePage * 50 + i + 1).padStart(2, "0")}
                  </span>
                  <input
                    type="checkbox"
                    aria-label={`${t.select} · ${blockLabel(block, source, locale)}`}
                    checked={selection.includes(id)}
                    onChange={(e) =>
                      onSelect(
                        e.target.checked
                          ? [...selection, id]
                          : selection.filter((x) => x !== id),
                      )
                    }
                  />
                </div>
                <div className="sequence-card-body">
                  {i === 0 && (
                    <BlockDropZone
                      locale={locale}
                      target={{ before: { blockId: id } }}
                      onDrop={onDrop}
                    />
                  )}

                  <button
                    className="sequence-card-select"
                    aria-pressed={selection.includes(id)}
                    onClick={() => onSelect([id])}
                  >
                    <span className="sequence-card-type">
                      <Icon size={16} />
                      {contribution?.title(locale)}
                      {block.draft && (
                        <span className="studio-block-state is-incomplete">
                          {w.unfinished}
                        </span>
                      )}
                      {document.graph.entryBlockId === id && (
                        <span className="entry-badge">
                          <Flag size={10} />
                          {t.entryBadge}
                        </span>
                      )}
                    </span>
                    {sender && (
                      <strong className="sequence-sender">
                        {sender.displayName}
                      </strong>
                    )}
                    <span className="sequence-content">
                      {contribution?.summary(block.config, source, locale)}
                    </span>
                  </button>
                  {editing.activeId === id && (
                    <div className="sequence-inline-editor">
                      <button
                        className="studio-icon sequence-editor-close"
                        type="button"
                        aria-label={t.close}
                        onClick={editing.onClose}
                      >
                        <X size={16} />
                      </button>
                      <BlockFields
                        block={block}
                        source={source}
                        locale={locale}
                        editing={editing}
                      />
                    </div>
                  )}
                  <div className="sequence-card-tools">
                    <button
                      className="studio-text-button"
                      onClick={() =>
                        onCommand({
                          type: "reorder",
                          blockId: id,
                          direction: "up",
                        })
                      }
                      disabled={
                        activePage * 50 + i === 0 ||
                        ports(block).length !== 1 ||
                        ports(
                          nodes.get(path.ids[activePage * 50 + i - 1] ?? "") ??
                            block,
                        ).length !== 1
                      }
                      aria-label={`${t.up} · ${blockLabel(block, source, locale)}`}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      className="studio-text-button"
                      onClick={() =>
                        onCommand({
                          type: "reorder",
                          blockId: id,
                          direction: "down",
                        })
                      }
                      disabled={
                        activePage * 50 + i >= path.ids.length - 1 ||
                        ports(block).length !== 1 ||
                        ports(
                          nodes.get(path.ids[activePage * 50 + i + 1] ?? "") ??
                            block,
                        ).length !== 1
                      }
                      aria-label={`${t.down} · ${blockLabel(block, source, locale)}`}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <span className="sequence-id">{id.slice(0, 8)}</span>
                    {ports(block).length === 1 && (
                      <button
                        className="studio-text-button"
                        onClick={() => onInsert(id, ports(block)[0]!.id)}
                      >
                        <Plus size={14} />
                        {t.insertAfter}
                      </button>
                    )}
                  </div>
                </div>
              </li>
              <li className="sequence-drop-row" aria-hidden="true">
                <BlockDropZone
                  locale={locale}
                  target={
                    ports(block).length === 1
                      ? { after: { blockId: id, portId: ports(block)[0]!.id } }
                      : undefined
                  }
                  onDrop={onDrop}
                />
              </li>
            </Fragment>
          );
        })}
      </ol>
      {lastPage > 0 && (
        <nav className="sequence-pagination" aria-label={t.path}>
          <button
            className="studio-text-button"
            disabled={activePage === 0}
            onClick={() => setPage(activePage - 1)}
          >
            {t.previousPath}
          </button>
          <span>
            {activePage + 1} / {lastPage + 1}
          </span>
          <button
            className="studio-text-button"
            disabled={activePage === lastPage}
            onClick={() => setPage(activePage + 1)}
          >
            {t.more}
          </button>
        </nav>
      )}
      {last && activePage === lastPage && (
        <section className="sequence-branches">
          {path.stop === "branch" && <p>{t.branch}</p>}
          {ports(last).map((port) => {
            const edge = document.graph.edges.find(
              (e) => e.fromBlockId === last.id && e.fromPortId === port.id,
            );
            return (
              <button
                key={port.id}
                className="sequence-branch"
                onClick={() =>
                  edge ? follow(edge.toBlockId) : onInsert(last.id, port.id)
                }
              >
                <span>{portLabel(last, port.id, locale)}</span>
                {edge ? <ArrowRight size={17} /> : <Plus size={17} />}
              </button>
            );
          })}
          {path.continuation && (
            <>
              <p>{path.stop === "cycle" ? t.loop : t.merge}</p>
              <button
                className="sequence-branch"
                onClick={() => follow(path.continuation!)}
              >
                {t.more}
                <ArrowRight size={17} />
              </button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
