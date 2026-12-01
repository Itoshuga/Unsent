"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  MiniMap,
  Controls,
  Handle,
  Position,
  useUpdateNodeInternals,
  useReactFlow,
  useNodesInitialized,
  MarkerType,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { MessageSquare } from "lucide-react";
import type { NarrativeBlock } from "@/core/story/schema";
import type { Locale } from "@/i18n/locales";
import type { SceneDocument, StudioScene } from "../model/schema";
import { ports, type StudioCommand } from "../model/commands";
import { arrangeGraph } from "../model/projection";
import { studioCopy } from "./copy";
import { blockContribution } from "./blocks/registry";
import { blockLabel, portLabel } from "./labels";
type NarrativeNode = Node<
  {
    block: NarrativeBlock;
    source: StudioScene;
    locale: Locale;
    entry: boolean;
  },
  "narrative"
>;
function NarrativeCanvasNode({ id, data, selected }: NodeProps<NarrativeNode>) {
  const contribution = blockContribution(data.block.type),
    Icon = contribution?.icon ?? MessageSquare,
    output = ports(data.block),
    update = useUpdateNodeInternals(),
    portKey = output.map((p) => p.id).join(","),
    t = studioCopy(data.locale);
  useEffect(() => {
    update(id);
  }, [id, portKey, update]);
  return (
    <div
      className={`narrative-node tone-${contribution?.tone ?? "sage"}`}
      data-selected={selected}
      style={{ minHeight: Math.max(150, 90 + output.length * 30) }}
    >
      <Handle
        type="target"
        position={Position.Left}
        id="input"
        aria-label={t.target}
      />
      <div className="narrative-node-heading">
        <Icon size={17} />
        <strong>{contribution?.title(data.locale) ?? data.block.type}</strong>
        {data.entry && <span className="entry-dot" title={t.entryBadge} />}
      </div>
      <p>
        {contribution?.summary(data.block.config, data.source, data.locale)}
      </p>
      <div className="narrative-node-ports">
        {output.map((port, i) => (
          <div
            key={port.id}
            className="narrative-node-port"
            style={{ top: 90 + i * 30 }}
          >
            <span>{portLabel(data.block, port.id, data.locale)}</span>
            <Handle
              type="source"
              position={Position.Right}
              id={port.id}
              style={{ top: 15 }}
              aria-label={`${t.output} · ${portLabel(data.block, port.id, data.locale)}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
const nodeTypes = { narrative: NarrativeCanvasNode };
interface Props {
  document: SceneDocument;
  source: StudioScene;
  locale: Locale;
  selection: readonly string[];
  onSelect: (ids: string[]) => void;
  onCommand: (command: StudioCommand) => void;
  onCreate: (type: string, position: { x: number; y: number }) => void;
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
  fitSignal,
  reveal,
}: Props) {
  const t = studioCopy(locale),
    flow = useReactFlow<NarrativeNode>(),
    [transient, setTransient] = useState<{
      document: SceneDocument;
      positions: ReadonlyMap<string, { x: number; y: number }>;
      measured: ReadonlyMap<string, NonNullable<NarrativeNode["measured"]>>;
    }>({ document, positions: new Map(), measured: new Map() });
  const initialized = useNodesInitialized(),
    fitted = useRef(false);
  useEffect(() => {
    if (initialized && !fitted.current) {
      fitted.current = true;
      void flow.fitView({ padding: "12%", maxZoom: 1, duration: 0 });
    }
  }, [initialized, flow]);
  if (transient.document !== document)
    setTransient({
      document,
      positions: new Map(),
      measured: transient.measured,
    });
  const fallback = useMemo(
    () => new Map(arrangeGraph(document.graph).map((p) => [p.id, p])),
    [document.graph],
  );
  const positions = useMemo(
    () => new Map(document.layout.nodes.map((p) => [p.id, p])),
    [document.layout.nodes],
  );
  const nodeData = useMemo(
    () =>
      new Map(
        document.graph.blocks.map((block) => [
          block.id,
          {
            block,
            source,
            locale,
            entry: document.graph.entryBlockId === block.id,
          },
        ]),
      ),
    [document.graph, source, locale],
  );
  const selectionSet = new Set(selection);
  const nodes: NarrativeNode[] = document.graph.blocks.map((block) => ({
    id: block.id,
    type: "narrative",
    position: (transient.document === document
      ? transient.positions.get(block.id)
      : undefined) ??
      positions.get(block.id) ??
      fallback.get(block.id) ?? { x: 0, y: 0 },
    selected: selectionSet.has(block.id),
    ...(transient.measured.has(block.id)
      ? { measured: transient.measured.get(block.id)! }
      : {}),
    data: nodeData.get(block.id)!,
    ariaLabel: blockLabel(block, source, locale),
  }));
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
  useEffect(() => {
    if (reveal)
      void flow.fitView({
        nodes: [{ id: reveal.id }],
        padding: "45%",
        maxZoom: 1.15,
        duration: 0,
      });
  }, [reveal, flow]);
  return (
    <div
      className="studio-flow"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData("application/unsent-block");
        if (type)
          onCreate(
            type,
            flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }),
          );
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
        selectionOnDrag={false}
        panOnDrag
        panOnScroll
        zoomOnPinch
        connectOnClick
        nodesFocusable
        edgesFocusable
        autoPanOnNodeFocus
        onlyRenderVisibleElements={document.graph.blocks.length > 300}
        onNodesChange={(changes) => {
          const next = changes.applyTo(nodes);
          const ids = next.filter((n) => n.selected).map((n) => n.id);
          if (ids.join("|") !== selection.join("|")) onSelect(ids);
          setTransient({
            document,
            positions: new Map(next.map((n) => [n.id, n.position])),
            measured: new Map(
              next.flatMap((n) =>
                n.measured ? [[n.id, n.measured] as const] : [],
              ),
            ),
          });
          const stopped = changes
            .getByType("position")
            .filter((c) => c.position && c.dragging === false);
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
        <Controls showInteractive={false} />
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
