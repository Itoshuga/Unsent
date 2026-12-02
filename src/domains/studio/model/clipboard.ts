import { z } from "zod";
import { draftBlockSchema } from "@/domains/stories/model/schema";
import { draftGraphSchema } from "@/domains/stories/model/schema";
import { parseData } from "@/core/shared/json";
import { diagnostic, type Result } from "@/core/shared/diagnostics";
import { pointSchema, type SceneDocument, type StudioScene } from "./schema";
import { remapAddresses } from "./commands";
import { validateSceneDocument } from "./validation";
export const clipboardSchema = z.strictObject({
  version: z.literal(1),
  storyId: z.uuid(),
  sceneId: z.string(),
  blocks: z.array(draftBlockSchema).min(1).max(20_000),
  edges: draftGraphSchema.shape.edges,
  positions: z.array(pointSchema).max(20_000),
});
export function copyBlocks(
  doc: SceneDocument,
  source: StudioScene,
  selection: readonly string[],
) {
  const ids = new Set(selection);
  return {
    version: 1 as const,
    storyId: source.context.storyId,
    sceneId: source.scene.id,
    blocks: doc.graph.blocks.filter((b) => ids.has(b.id)),
    edges: doc.graph.edges.filter(
      (e) => ids.has(e.fromBlockId) && ids.has(e.toBlockId),
    ),
    positions: doc.layout.nodes.filter((p) => ids.has(p.id)),
  };
}
export function pasteBlocks(
  before: SceneDocument,
  input: unknown,
  source: StudioScene,
  id: () => string,
): Result<SceneDocument> {
  const parsed = parseData(clipboardSchema, input);
  if (!parsed.ok) return parsed;
  const data = parsed.value;
  if (data.storyId !== source.context.storyId)
    return { ok: false, diagnostics: [diagnostic("studio.clipboard_story")] };
  const ids = new Map(data.blocks.map((b) => [b.id, id()]));
  return validateSceneDocument(
    {
      graph: {
        ...before.graph,
        entryBlockId: before.graph.entryBlockId ?? ids.get(data.blocks[0]!.id),
        blocks: [
          ...before.graph.blocks,
          ...data.blocks.map((b) => ({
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
        ],
        edges: [
          ...before.graph.edges,
          ...data.edges.map((e) => ({
            ...e,
            id: id(),
            fromBlockId: ids.get(e.fromBlockId)!,
            toBlockId: ids.get(e.toBlockId)!,
          })),
        ],
      },
      layout: {
        ...before.layout,
        nodes: [
          ...before.layout.nodes,
          ...data.blocks.map((b, index) => {
            const p = data.positions.find((p) => p.id === b.id);
            return {
              id: ids.get(b.id)!,
              x: (p?.x ?? index * 40) + 48,
              y: (p?.y ?? index * 160) + 48,
            };
          }),
        ],
      },
    },
    source,
  );
}
