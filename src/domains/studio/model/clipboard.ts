import { z } from "zod";
import { draftBlockSchema } from "@/domains/stories/model/schema";
import { draftGraphSchema } from "@/domains/stories/model/schema";
import { parseData } from "@/core/shared/json";
import { diagnostic, type Result } from "@/core/shared/diagnostics";
import {
  canvasCoordinateLimit,
  pointSchema,
  type SceneDocument,
  type StudioGraph,
  type StudioScene,
} from "./schema";
import { ports, remapAddresses } from "./commands";
import { arrangeGraph, sequencePath } from "./projection";
import { refreshConversationDrafts } from "./block-editing";
import { validateSceneDocument } from "./validation";
export const clipboardSchema = z.strictObject({
  version: z.literal(1),
  storyId: z.uuid(),
  sceneId: z.string(),
  blocks: z.array(draftBlockSchema).min(1).max(20_000),
  edges: draftGraphSchema.shape.edges,
  positions: z.array(pointSchema).max(20_000),
});
export type PastePlacement = {
  position?: { x: number; y: number };
  afterBlockId?: string;
};

function copiedPositions(
  data: z.infer<typeof clipboardSchema>,
  ids: ReadonlyMap<string, string>,
  at?: PastePlacement["position"],
) {
  const saved = new Map(data.positions.map((p) => [p.id, p]));
  const points = data.blocks.map((block, index) => {
    const point = saved.get(block.id);
    return {
      id: ids.get(block.id)!,
      x: point?.x ?? index * 40,
      y: point?.y ?? Math.min(index * 160, canvasCoordinateLimit),
    };
  });
  function offset(axis: "x" | "y") {
    const values = points.map((point) => point[axis]);
    const min = Math.min(...values),
      max = Math.max(...values);
    const requested = at ? at[axis] - min : 48;
    return Math.max(
      -canvasCoordinateLimit - min,
      Math.min(canvasCoordinateLimit - max, requested),
    );
  }
  const dx = offset("x"),
    dy = offset("y");
  return points.map((p) => ({ id: p.id, x: p.x + dx, y: p.y + dy }));
}

// Only splice a copy if the path and its continuation are both unambiguous.
// A branch or a disconnected selection can still be pasted independently.
function insertCopiedPath(
  before: StudioGraph,
  copied: StudioGraph,
  afterBlockId: string | undefined,
  id: () => string,
): StudioGraph["edges"] {
  const edges = [...before.edges, ...copied.edges];
  if (!afterBlockId || !copied.entryBlockId) return edges;
  const previous = before.blocks.find((block) => block.id === afterBlockId);
  const output = previous && ports(previous);
  if (output?.length !== 1) return edges;
  const path = sequencePath(copied, copied.entryBlockId);
  if (path.ids.length !== copied.blocks.length || path.stop === "cycle")
    return edges;
  const successor = before.edges.find(
    (e) => e.fromBlockId === afterBlockId && e.fromPortId === output[0]!.id,
  );
  if (successor) {
    const last = copied.blocks.find((block) => block.id === path.ids.at(-1))!;
    const lastOutputs = ports(last);
    if (path.stop !== "end" || lastOutputs.length !== 1) return edges;
    edges[edges.indexOf(successor)] = {
      ...successor,
      fromBlockId: last.id,
      fromPortId: lastOutputs[0]!.id,
    };
  }
  edges.push({
    id: id(),
    fromBlockId: afterBlockId,
    fromPortId: output[0]!.id,
    toBlockId: copied.entryBlockId,
  });
  return edges;
}
export function copyBlocks(
  doc: SceneDocument,
  source: StudioScene,
  selection: readonly string[],
) {
  const ids = new Set(selection);
  const blocks = doc.graph.blocks.filter((b) => ids.has(b.id));
  const positions = doc.layout.nodes.filter((point) => ids.has(point.id));
  if (positions.length !== blocks.length) {
    const savedIds = new Set(positions.map((point) => point.id));
    positions.push(
      ...arrangeGraph(doc.graph).filter(
        (point) => ids.has(point.id) && !savedIds.has(point.id),
      ),
    );
  }
  return {
    version: 1 as const,
    storyId: source.context.storyId,
    sceneId: source.scene.id,
    blocks,
    edges: doc.graph.edges.filter(
      (e) => ids.has(e.fromBlockId) && ids.has(e.toBlockId),
    ),
    positions,
  };
}
export function pasteBlocks(
  before: SceneDocument,
  input: unknown,
  source: StudioScene,
  id: () => string,
  placement?: PastePlacement,
): Result<SceneDocument> {
  const parsed = parseData(clipboardSchema, input);
  if (!parsed.ok) return parsed;
  const data = parsed.value;
  if (data.storyId !== source.context.storyId)
    return { ok: false, diagnostics: [diagnostic("studio.clipboard_story")] };
  const ids = new Map(data.blocks.map((b) => [b.id, id()]));
  const incoming = new Set(data.edges.map((edge) => edge.toBlockId));
  const entry =
    data.blocks.find((block) => !incoming.has(block.id)) ?? data.blocks[0]!;
  const copied = {
    sceneId: source.scene.id,
    entryBlockId: ids.get(entry.id)!,
    blocks: data.blocks.map((b) => ({
      ...b,
      id: ids.get(b.id)!,
      config: remapAddresses(
        b.config,
        data.sceneId,
        source.chapterId,
        source.scene.id,
        ids,
      ),
    })),
    edges: data.edges.map((e) => ({
      ...e,
      id: id(),
      fromBlockId: ids.get(e.fromBlockId)!,
      toBlockId: ids.get(e.toBlockId)!,
    })),
  };
  return validateSceneDocument(
    {
      graph: refreshConversationDrafts(
        {
          ...before.graph,
          entryBlockId: before.graph.entryBlockId ?? copied.entryBlockId,
          blocks: [...before.graph.blocks, ...copied.blocks],
          edges: insertCopiedPath(
            before.graph,
            copied,
            placement?.afterBlockId,
            id,
          ),
        },
        source,
      ),
      layout: {
        ...before.layout,
        nodes: [
          ...before.layout.nodes,
          ...copiedPositions(data, ids, placement?.position),
        ],
      },
    },
    source,
  );
}
