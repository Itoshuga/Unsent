"use client";
import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useImperativeHandle,
  type RefObject,
} from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  MiniMap,
  SelectionMode,
  useReactFlow,
  useNodesInitialized,
  MarkerType,
  type XYPosition,
} from "@xyflow/react";
import "./canvas-workspace.css";
import { CanvasTools, type CanvasTool } from "./canvas-tools";
import { NarrativeCanvasNode, type NarrativeNode } from "./canvas-node";
import type { BlockEditing } from "./block-fields";
import type { Locale } from "@/i18n/locales";
import type { SceneDocument, StudioScene } from "../model/schema";
import { ports, type StudioCommand } from "../model/commands";
import { arrangeGraph } from "../model/projection";
import { studioCopy } from "./copy";
import { blockLabel } from "./labels";
import {
  blockMenuTarget,
  studioMenuGestures,
  type StudioMenuRequest,
} from "./studio-menu-gesture";
const nodeTypes = { narrative: NarrativeCanvasNode };
interface Props {
  document: SceneDocument;
  source: StudioScene;
  locale: Locale;
  selection: readonly string[];
  onSelect: (ids: string[], edit?: boolean) => void;
  editing: BlockEditing;
  api: RefObject<{ center: () => { x: number; y: number } } | null>;
  onCommand: (command: StudioCommand) => void;
  onCreate: (type: string, position: { x: number; y: number }) => void;
  onOpenMenu?: (request: StudioMenuRequest) => void;
  fitSignal: number;
  reveal: { id: string; serial: number } | null;
}
function FlowCanvas({
  document,
  source,
  locale,
  selection,
  onSelect,
  onCommand,
  onCreate,
  onOpenMenu,
  fitSignal,
  reveal,
  editing,
  api,
}: Props) {
  const t = studioCopy(locale),
    flow = useReactFlow<NarrativeNode>(),
    [tool, setTool] = useState<CanvasTool>("select"),
    [dragPositions, setDragPositions] = useState<
      ReadonlyMap<string, XYPosition>
    >(new Map()),
    [measured, setMeasured] = useState<
      ReadonlyMap<string, NonNullable<NarrativeNode["measured"]>>
    >(new Map());
  const container = useRef<HTMLDivElement>(null);
  useImperativeHandle(
    api,
    () => ({
      center: () => {
        const r = container.current?.getBoundingClientRect();
        return flow.screenToFlowPosition({
          x: (r?.x ?? 0) + (r?.width ?? 800) / 2 - 160,
          y: (r?.y ?? 0) + (r?.height ?? 600) / 2 - 100,
        });
      },
    }),
    [flow],
  );
  const initialized = useNodesInitialized(),
    fitted = useRef(false);
  useEffect(() => {
    if (initialized && !fitted.current) {
      fitted.current = true;
      void flow.fitView({ padding: "12%", maxZoom: 1, duration: 0 });
    }
  }, [initialized, flow]);
  const positions = useMemo(
    () => new Map(document.layout.nodes.map((p) => [p.id, p])),
    [document.layout.nodes],
  );
  const nodes = useMemo<NarrativeNode[]>(() => {
    const selectionSet = new Set(selection);
    const blocks = document.graph.blocks;
    const fallback = blocks.some((block) => !positions.has(block.id))
      ? new Map(arrangeGraph(document.graph).map((point) => [point.id, point]))
      : new Map<string, XYPosition>();
    return blocks.map((block) => ({
      id: block.id,
      type: "narrative",
      position: dragPositions.get(block.id) ??
        positions.get(block.id) ??
        fallback.get(block.id) ?? { x: 0, y: 0 },
      selected: selectionSet.has(block.id),
      dragHandle: ".studio-node-drag",
      ...(measured.get(block.id) ? { measured: measured.get(block.id)! } : {}),
      data: {
        block,
        source,
        locale,
        entry: document.graph.entryBlockId === block.id,
        editing,
        onEdit: () => onSelect([block.id], true),
      },
      ariaLabel: blockLabel(block, source, locale),
    }));
  }, [
    document.graph,
    selection,
    positions,
    dragPositions,
    measured,
    source,
    locale,
    editing,
    onSelect,
  ]);
  const edges = useMemo(
    () =>
      document.graph.edges.map((e) => ({
        id: e.id,
        source: e.fromBlockId,
        sourceHandle: e.fromPortId,
        target: e.toBlockId,
        targetHandle: "input",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        ariaLabel: `${e.fromBlockId} → ${e.toBlockId}`,
        deletable: false,
      })),
    [document.graph.edges],
  );
  useEffect(() => {
    if (fitSignal) void flow.fitView({ padding: "12%", duration: 0 });
  }, [fitSignal, flow]);
  const lastReveal = useRef<number | null>(null);
  useEffect(() => {
    if (!flow.viewportInitialized) return;
    const activeId = editing.activeId;
    const requested = reveal && reveal.serial !== lastReveal.current;
    if (requested) lastReveal.current = reveal.serial;
    if (requested && !activeId) {
      void flow.fitView({
        nodes: [{ id: reveal.id }],
        padding: "16%",
        maxZoom: 1,
        duration: 0,
      });
    }
    if (!activeId) return;
    const frame = requestAnimationFrame(() => {
      const pane = container.current?.getBoundingClientRect();
      const card = container.current?.querySelector<HTMLElement>(
        `.react-flow__node[data-id="${CSS.escape(activeId)}"] .narrative-node`,
      );
      const node = flow.getInternalNode(activeId);
      if (!pane || !node) return;
      if (!card) {
        // A selected offscreen node may not yet be mounted in a large graph.
        const { x, y } = node.internals.positionAbsolute;
        void flow.setCenter(x + 170, y + 100, { zoom: 1 });
        return;
      }
      const margin = 14;
      const availableWidth = Math.max(1, pane.width - margin * 2);
      const availableHeight = Math.max(1, pane.height - margin - 60);
      const viewport = flow.getViewport();
      const zoom = Math.max(
        0.075,
        Math.min(
          Math.max(0.9, viewport.zoom),
          availableWidth / card.offsetWidth,
          availableHeight / card.offsetHeight,
        ),
      );
      const { x, y } = node.internals.positionAbsolute;
      // Move only as far as necessary, leaving the pan and zoom controls clear.
      const left = Math.max(
        margin,
        Math.min(
          x * zoom + viewport.x,
          margin + availableWidth - card.offsetWidth * zoom,
        ),
      );
      const top = Math.max(
        margin,
        Math.min(
          y * zoom + viewport.y,
          margin + availableHeight - card.offsetHeight * zoom,
        ),
      );
      void flow.setViewport({ x: left - x * zoom, y: top - y * zoom, zoom });
    });
    return () => cancelAnimationFrame(frame);
  }, [reveal, editing.activeId, initialized, flow]);
  const menu = studioMenuGestures(onOpenMenu, (element, point) => {
    if (element.closest(".react-flow__panel")) return null;
    const position = flow.screenToFlowPosition(point);
    if (selection.length && element.closest(".react-flow__nodesselection-rect"))
      return { kind: "blocks", ids: [...selection] };
    let id = element.closest<HTMLElement>(".react-flow__node")?.dataset.id;
    if (
      !id &&
      tool === "pan" &&
      element.classList.contains("react-flow__pane")
    ) {
      // Hand mode lets drags pass through cards. A secondary click can still target one.
      const hits = flow.getIntersectingNodes(
        { ...position, width: 1, height: 1 },
        true,
      );
      id = hits.sort(
        (a, b) =>
          (flow.getInternalNode(b.id)?.internals.z ?? 0) -
          (flow.getInternalNode(a.id)?.internals.z ?? 0),
      )[0]?.id;
    }
    return id ? blockMenuTarget(id, selection) : { kind: "canvas", position };
  });
  return (
    <div
      className="studio-flow"
      ref={container}
      data-tool={tool}
      role="region"
      tabIndex={0}
      aria-label={t.canvas}
      aria-keyshortcuts="Shift+F10"
      onContextMenuCapture={menu.onContextMenuCapture}
      onKeyDownCapture={(event) => {
        menu.onKeyDownCapture(event);
        if (event.defaultPrevented) return;
        const node = event.target as HTMLElement;
        if (
          tool !== "select" ||
          event.key !== "Enter" ||
          !node.classList.contains("react-flow__node") ||
          !node.dataset.id
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        onSelect([node.dataset.id], true);
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("application/unsent-block")) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }
      }}
      onDrop={(e) => {
        const type = e.dataTransfer.getData("application/unsent-block");
        if (type) {
          e.preventDefault();
          setTool("select");
          onCreate(
            type,
            flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }),
          );
        }
      }}
    >
      <ReactFlow<NarrativeNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: "12%", maxZoom: 1 }}
        minZoom={0.075}
        maxZoom={4}
        deleteKeyCode={null}
        forceColorMode="dark"
        selectionOnDrag={tool === "select"}
        selectionKeyCode={null}
        selectionMode={SelectionMode.Partial}
        multiSelectionKeyCode={["Shift", "Meta", "Control"]}
        nodesDraggable={tool === "select"}
        elementsSelectable={tool === "select"}
        nodesConnectable={tool === "select"}
        selectNodesOnDrag={false}
        zoomOnDoubleClick={false}
        panOnDrag={tool === "pan" ? [0, 1] : [1]}
        panOnScroll
        zoomOnPinch
        connectOnClick
        nodesFocusable={tool === "select"}
        edgesFocusable={false}
        autoPanOnNodeFocus
        onlyRenderVisibleElements={document.graph.blocks.length > 300}
        onNodesChange={(changes) => {
          const selectionChanges = changes.getByType("select");
          if (selectionChanges.length) {
            const ids = new Set(selection);
            for (const change of selectionChanges) {
              if (change.selected) ids.add(change.id);
              else ids.delete(change.id);
            }
            onSelect([...ids], false);
          }
          const dimensions = changes.getByType("dimensions");
          if (dimensions.length)
            setMeasured((previous) => {
              const next = new Map(previous);
              for (const change of dimensions)
                if (change.dimensions) next.set(change.id, change.dimensions);
              return next;
            });
          const moves = changes.getByType("position");
          if (moves.length)
            setDragPositions((previous) => {
              const next = new Map(previous);
              for (const change of moves) {
                if (change.dragging && change.position)
                  next.set(change.id, change.position);
                else next.delete(change.id);
              }
              return next;
            });
          const stopped = moves.filter(
            (c) => c.position && c.dragging === false,
          );
          if (stopped.length)
            onCommand({
              type: "layout",
              nodes: stopped.map((c) => ({
                id: c.id,
                x: c.position!.x,
                y: c.position!.y,
              })),
            });
        }}
        onConnect={(c) => {
          if (c.source && c.target && c.sourceHandle)
            onCommand({
              type: "connect",
              source: c.source,
              port: c.sourceHandle,
              target: c.target,
            });
        }}
        isValidConnection={(c) =>
          !!c.source &&
          !!c.target &&
          !!c.sourceHandle &&
          document.graph.blocks.some(
            (b) =>
              b.id === c.source &&
              ports(b).some((p) => p.id === c.sourceHandle),
          ) &&
          !document.graph.edges.some(
            (e) =>
              e.fromBlockId === c.source && e.fromPortId === c.sourceHandle,
          )
        }
        ariaLabelConfig={{
          "controls.zoomIn.ariaLabel": t.zoomIn,
          "controls.zoomOut.ariaLabel": t.zoomOut,
          "controls.fitView.ariaLabel": t.fit,
          "minimap.ariaLabel": t.minimap,
          "node.a11yDescription.default": t.connectionHint,
          "node.a11yDescription.keyboardDisabled": t.connectionHint,
        }}
      >
        <Background gap={24} size={1} />
        <MiniMap
          pannable
          zoomable
          nodeColor="#6e8f74"
          style={{ width: 140, height: 85 }}
        />
        <CanvasTools
          locale={locale}
          tool={tool}
          onTool={setTool}
          hasBlocks={nodes.length > 0}
        />
      </ReactFlow>
    </div>
  );
}
export function StudioCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <FlowCanvas {...props} />
    </ReactFlowProvider>
  );
}
