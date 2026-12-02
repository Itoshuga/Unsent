import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  Check,
  ChevronLeft,
  Compass,
  MessageSquare,
  Plus,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { SceneDocument, StudioScene } from "../model/schema";
import { ports, type StudioCommand } from "../model/commands";
import { sequencePath } from "../model/projection";
import type { BlockEditing } from "./block-fields";
import type { InsertionTarget } from "./block-drop-zone";
import { BlockSelect } from "./block-select";
import { studioCopy } from "./copy";
import { sequenceCopy } from "./sequence-copy";
import { blockLabel } from "./labels";
import { SequenceStep } from "./sequence-step";
import { SequenceRoutes } from "./sequence-routes";
import {
  blockMenuTarget,
  studioMenuGestures,
  type StudioMenuRequest,
} from "./studio-menu-gesture";
import "./sequence-workspace.css";

const pageSize = 50;
type Props = {
  document: SceneDocument;
  source: StudioScene;
  locale: Locale;
  selection: readonly string[];
  trail: readonly string[];
  onPath: (path: readonly string[]) => void;
  onSelect: (ids: string[], edit?: boolean) => void;
  onCommand: (command: StudioCommand) => void;
  onInsert: (blockId: string, port: string) => void;
  onAdd: () => void;
  editing: BlockEditing;
  onDrop: (type: string, target?: InsertionTarget) => void;
  onOpenMenu?: (request: StudioMenuRequest) => void;
  beforeOrganize?: () => boolean;
};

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
  onOpenMenu,
  beforeOrganize,
}: Props) {
  const t = studioCopy(locale);
  const s = sequenceCopy(locale);
  const graph = document.graph;
  const nodes = useMemo(
    () => new Map(graph.blocks.map((block) => [block.id, block])),
    [graph.blocks],
  );
  const allPorts = useMemo(
    () => new Map(graph.blocks.map((block) => [block.id, ports(block)])),
    [graph.blocks],
  );
  const activeTrail = trail.filter((id) => nodes.has(id));
  const start = activeTrail.at(-1) ?? graph.entryBlockId;
  const path = useMemo(() => sequencePath(graph, start), [graph, start]);
  const [organizing, setOrganizing] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const selectedId = selection.at(-1);
  const [requestedPage, setRequestedPage] = useState<{
    start: string | null;
    selectedId: string | undefined;
    page: number;
  }>();
  const lastPage = Math.max(0, Math.ceil(path.ids.length / pageSize) - 1);
  const selectedPage = selectedId
    ? Math.max(0, Math.floor(path.ids.indexOf(selectedId) / pageSize))
    : 0;
  const page =
    requestedPage?.start === start && requestedPage.selectedId === selectedId
      ? Math.min(lastPage, requestedPage.page)
      : selectedPage;
  const visible = path.ids.slice(page * pageSize, (page + 1) * pageSize);
  const last = nodes.get(path.ids.at(-1) ?? "");
  const outputs = last ? (allPorts.get(last.id) ?? []) : [];
  const viewport = useRef<HTMLDivElement>(null);
  function startOrganizing() {
    if (editing.activeId && beforeOrganize?.() === false) return;
    setBrowsing(false);
    setOrganizing(true);
  }
  const menu = studioMenuGestures(onOpenMenu, (element) => {
    const id = element.closest<HTMLElement>("[data-step-id]")?.dataset.stepId;
    if (id && !element.closest(".sequence-drop-zone"))
      return blockMenuTarget(id, selection);
    if (element.closest("button")) return null;
    return {
      kind: "sequence",
      organize: startOrganizing,
    };
  });

  // Reveal a newly inserted or selected step even on a different page. Keep
  // focus in the current input and do not move the page while typing.
  useLayoutEffect(() => {
    const scroller = viewport.current;
    if (!selectedId || !scroller) return;
    const step = scroller.querySelector<HTMLElement>(
      `[data-step-id="${CSS.escape(selectedId)}"]`,
    );
    if (!step) return;
    const top =
      step.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    if (top < 0 || top + 70 > scroller.clientHeight)
      scroller.scrollTop += top - 12;
  }, [selectedId, page, start]);

  function follow(id: string, newPath = false) {
    setBrowsing(false);
    setOrganizing(false);
    if ((newPath || !path.ids.includes(id)) && start !== id)
      onPath([...activeTrail, id]);
    if (newPath && viewport.current) viewport.current.scrollTop = 0;
    onSelect([id]);
  }
  function changePage(next: number) {
    setRequestedPage({ start, selectedId, page: next });
    viewport.current?.scrollTo({ top: 0 });
  }
  const browseOptions =
    browsing || !graph.entryBlockId
      ? graph.blocks.map((b) => ({
          id: b.id,
          label: blockLabel(b, source, locale),
        }))
      : [];
  if (!graph.blocks.length)
    return (
      <section
        className="sequence-blank"
        aria-label={t.sequence}
        aria-keyshortcuts="Shift+F10"
        tabIndex={0}
        {...menu}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("application/unsent-block"))
            e.preventDefault();
        }}
        onDrop={(e) => {
          const type = e.dataTransfer.getData("application/unsent-block");
          if (type) {
            e.preventDefault();
            onDrop(type);
          }
        }}
      >
        <div className="sequence-blank-card">
          <span className="sequence-blank-icon">
            <MessageSquare size={25} aria-hidden="true" />
          </span>
          <h2>{s.firstTitle}</h2>
          <p>{s.firstHint}</p>
          <button
            type="button"
            className="studio-primary"
            onClick={() => onDrop("conversation.start")}
          >
            <MessageSquare size={16} aria-hidden="true" />
            {s.writeFirst}
          </button>
          <button
            type="button"
            className="sequence-quiet-button"
            onClick={onAdd}
          >
            <Plus size={16} />
            {s.chooseOther}
          </button>
        </div>
      </section>
    );
  return (
    <div
      className="studio-sequence sequence-workspace"
      ref={viewport}
      role="region"
      tabIndex={0}
      aria-label={t.sequence}
      aria-keyshortcuts="Shift+F10"
      {...menu}
    >
      <div className="sequence-manuscript">
        <header className="sequence-page-heading">
          <div>
            <h2>{source.scene.title}</h2>
            {start && (
              <p>
                {path.ids.length} {path.ids.length === 1 ? s.step : s.steps}
                {graph.blocks.length !== path.ids.length &&
                  ` · ${s.currentPath}`}
              </p>
            )}
          </div>
          <div className="sequence-view-actions">
            <button
              type="button"
              className="sequence-quiet-button"
              aria-expanded={browsing}
              onClick={() => setBrowsing(!browsing)}
            >
              <Compass size={16} />
              {s.browse}
            </button>
            <button
              type="button"
              className="sequence-quiet-button"
              aria-pressed={organizing}
              onClick={() =>
                organizing ? setOrganizing(false) : startOrganizing()
              }
            >
              {organizing ? <Check size={15} /> : <ArrowDownUp size={15} />}{" "}
              {organizing ? s.done : s.organize}
            </button>
          </div>
        </header>
        {browsing && (
          <div className="sequence-browse-panel">
            <BlockSelect
              label={t.allBlocks}
              options={browseOptions}
              value=""
              onChange={(id) => {
                if (id) follow(id);
              }}
              locale={locale}
            />
          </div>
        )}
        {activeTrail.length > 0 && (
          <button
            type="button"
            className="sequence-back sequence-quiet-button"
            onClick={() => {
              onPath(activeTrail.slice(0, -1));
              viewport.current?.scrollTo({ top: 0 });
            }}
          >
            <ChevronLeft size={16} />
            {t.previousPath}
          </button>
        )}
        {!graph.entryBlockId && (
          <div className="sequence-browse-panel">
            <BlockSelect
              label={s.chooseStart}
              locale={locale}
              value=""
              options={browseOptions}
              onChange={(id) => {
                if (id) onCommand({ type: "entry", blockId: id });
              }}
            />
          </div>
        )}
        <ol
          className="sequence-list"
          start={page * pageSize + 1}
          aria-label={t.sequence}
        >
          {visible.map((id, i) => {
            const index = page * pageSize + i;
            const output = allPorts.get(id) ?? [];
            const portId = output.length === 1 ? output[0]?.id : undefined;
            const linear = (other: string | undefined) =>
              !!other &&
              output.length === 1 &&
              allPorts.get(other)?.length === 1 &&
              !source.incomingBlockIds.includes(id) &&
              !source.incomingBlockIds.includes(other);
            return (
              <SequenceStep
                key={id}
                block={nodes.get(id)!}
                source={source}
                locale={locale}
                number={index + 1}
                first={i === 0}
                entry={graph.entryBlockId === id}
                selected={selection.includes(id)}
                organizing={organizing}
                editing={editing}
                portId={portId}
                canMoveUp={linear(path.ids[index - 1])}
                canMoveDown={linear(path.ids[index + 1])}
                onEdit={() => onSelect([id])}
                onToggleSelection={() =>
                  onSelect(
                    selection.includes(id)
                      ? selection.filter((x) => x !== id)
                      : [...selection, id],
                    false,
                  )
                }
                onMove={(direction) =>
                  onCommand({ type: "reorder", blockId: id, direction })
                }
                onInsert={() => {
                  if (portId) onInsert(id, portId);
                }}
                onDrop={onDrop}
              />
            );
          })}
        </ol>
        {lastPage > 0 && (
          <nav className="sequence-pagination" aria-label={t.path}>
            <button
              className="sequence-quiet-button"
              disabled={!page}
              onClick={() => changePage(page - 1)}
            >
              {s.previous}
            </button>
            <span>
              {page + 1} / {lastPage + 1}
            </span>
            <button
              className="sequence-quiet-button"
              disabled={page === lastPage}
              onClick={() => changePage(page + 1)}
            >
              {s.next}
            </button>
          </nav>
        )}
        {last && page === lastPage && (
          <SequenceRoutes
            locale={locale}
            last={last}
            path={path}
            source={source}
            edges={graph.edges}
            nodes={nodes}
            outputs={outputs}
            follow={follow}
            onInsert={onInsert}
            onMessage={(blockId, portId) =>
              onDrop("message.text", { after: { blockId, portId } })
            }
          />
        )}
      </div>
    </div>
  );
}
