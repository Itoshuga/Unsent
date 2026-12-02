import type { DraftBlock as NarrativeBlock } from "@/domains/stories/model/schema";
import { builtinRegistry } from "@/core/blocks/builtins";
import {
  diagnostic,
  NarrativeFault,
  type Result,
} from "@/core/shared/diagnostics";
import type { DeepReadonly, JsonValue } from "@/core/shared/json";
import type { SceneDocument, StudioScene, SceneLayout } from "./schema";
import { refreshConversationDrafts } from "./block-editing";
import { validateSceneDocument } from "./validation";
type Point = SceneLayout["nodes"][number];
export type StudioCommand =
  | {
      type: "block.add";
      block: NarrativeBlock;
      position: Point;
      after?: { blockId: string; portId: string };
      before?: { blockId: string };
    }
  | { type: "block.update"; block: NarrativeBlock }
  | { type: "blocks.remove"; ids: readonly string[] }
  | { type: "connect"; source: string; port: string; target: string }
  | { type: "disconnect"; edgeId: string }
  | { type: "entry"; blockId: string | null }
  | { type: "layout"; nodes: readonly Point[] }
  | { type: "reorder"; blockId: string; direction: "up" | "down" };
export function ports(
  block: NarrativeBlock,
): readonly { id: string; required: boolean }[] {
  const parsed = builtinRegistry.prepare(block);
  return block.draft
    ? builtinRegistry.draftPorts(block)
    : parsed.ok
      ? parsed.value.ports
      : [];
}
export function applyStudioCommand(
  before: SceneDocument,
  command: StudioCommand,
  source: StudioScene,
  id: () => string,
): Result<SceneDocument> {
  let blocks = [...before.graph.blocks],
    edges = [...before.graph.edges],
    entry = before.graph.entryBlockId,
    positions = [...before.layout.nodes];
  try {
    const block = (key: string) => {
      const found = blocks.find((b) => b.id === key);
      if (!found) throw new NarrativeFault("studio.block_missing");
      return found;
    };
    switch (command.type) {
      case "block.add": {
        if (
          blocks.some((b) => b.id === command.block.id) ||
          command.position.id !== command.block.id
        )
          throw new NarrativeFault("studio.duplicate_id");
        if (command.before) {
          if (command.after)
            throw new NarrativeFault("studio.insertion_ambiguous");
          const target = block(command.before.blockId),
            incoming = edges.filter((e) => e.toBlockId === target.id),
            output = ports(command.block);
          if (incoming.length > 1 || output.length !== 1)
            throw new NarrativeFault("studio.insertion_ambiguous");
          edges = edges.map((e) =>
            e.toBlockId === target.id
              ? { ...e, toBlockId: command.block.id }
              : e,
          );
          edges.push({
            id: id(),
            fromBlockId: command.block.id,
            fromPortId: output[0]!.id,
            toBlockId: target.id,
          });
          if (entry === target.id) entry = command.block.id;
        }
        if (command.after) {
          const from = block(command.after.blockId);
          if (!ports(from).some((p) => p.id === command.after?.portId))
            throw new NarrativeFault("studio.port_invalid");
          const previous = edges.find(
            (e) =>
              e.fromBlockId === from.id &&
              e.fromPortId === command.after?.portId,
          );
          if (previous) {
            const outputs = ports(command.block);
            if (outputs.length !== 1)
              throw new NarrativeFault("studio.insertion_ambiguous");
            edges = edges.filter((e) => e.id !== previous.id);
            edges.push({
              ...previous,
              id: id(),
              fromBlockId: command.block.id,
              fromPortId: outputs[0]!.id,
            });
          }
          edges.push({
            id: id(),
            fromBlockId: from.id,
            fromPortId: command.after.portId,
            toBlockId: command.block.id,
          });
        }
        blocks.push(command.block);
        positions.push(command.position);
        entry ??= command.block.id;
        break;
      }
      case "block.update": {
        const old = block(command.block.id);
        if (
          old.type !== command.block.type ||
          old.version !== command.block.version
        )
          throw new NarrativeFault("studio.type_changed");
        blocks = blocks.map((b) =>
          b.id === command.block.id ? command.block : b,
        );
        const output = new Set(ports(command.block).map((p) => p.id));
        edges = edges.filter(
          (e) => e.fromBlockId !== command.block.id || output.has(e.fromPortId),
        );
        break;
      }
      case "blocks.remove": {
        const removing = new Set(command.ids);
        for (const key of removing) block(key);
        blocks = blocks.filter((b) => !removing.has(b.id));
        edges = edges.filter(
          (e) => !removing.has(e.fromBlockId) && !removing.has(e.toBlockId),
        );
        positions = positions.filter((p) => !removing.has(p.id));
        if (entry && removing.has(entry)) entry = null;
        break;
      }
      case "connect": {
        const from = block(command.source);
        block(command.target);
        if (
          !ports(from).some((p) => p.id === command.port) ||
          edges.some(
            (e) => e.fromBlockId === from.id && e.fromPortId === command.port,
          )
        )
          throw new NarrativeFault("studio.port_occupied");
        edges.push({
          id: id(),
          fromBlockId: from.id,
          fromPortId: command.port,
          toBlockId: command.target,
        });
        break;
      }
      case "disconnect":
        if (!edges.some((e) => e.id === command.edgeId))
          throw new NarrativeFault("studio.edge_missing");
        edges = edges.filter((e) => e.id !== command.edgeId);
        break;
      case "entry":
        if (command.blockId) block(command.blockId);
        entry = command.blockId;
        break;
      case "layout": {
        const changed = new Map(command.nodes.map((n) => [n.id, n]));
        for (const key of changed.keys()) block(key);
        positions = positions.filter((p) => !changed.has(p.id));
        positions.push(...changed.values());
        break;
      }
      case "reorder": {
        const incoming = edges.filter((e) => e.toBlockId === command.blockId);
        const node = block(command.blockId),
          outputs = ports(node);
        const next = edges.find((e) => e.fromBlockId === node.id),
          previous = incoming[0];
        const otherId =
          command.direction === "up" ? previous?.fromBlockId : next?.toBlockId;
        if (!otherId) throw new NarrativeFault("studio.reorder_ambiguous");
        const other = block(otherId),
          otherIn = edges.filter((e) => e.toBlockId === otherId),
          otherOut = edges.filter((e) => e.fromBlockId === otherId);
        if (
          incoming.length > 1 ||
          outputs.length !== 1 ||
          ports(other).length !== 1 ||
          otherIn.length > 1 ||
          otherOut.length > 1 ||
          edges.filter((e) => e.fromBlockId === node.id).length > 1 ||
          otherId === node.id
        )
          throw new NarrativeFault("studio.reorder_ambiguous");
        const first = command.direction === "up" ? other : node,
          second = command.direction === "up" ? node : other;
        const firstIn = edges.find((e) => e.toBlockId === first.id),
          secondOut = edges.find((e) => e.fromBlockId === second.id);
        if (
          source.incomingBlockIds.some(
            (key) => key === first.id || key === second.id,
          )
        )
          throw new NarrativeFault("studio.reorder_ambiguous");
        if (
          firstIn?.fromBlockId === second.id ||
          secondOut?.toBlockId === first.id
        )
          throw new NarrativeFault("studio.reorder_ambiguous");
        edges = edges.filter(
          (e) =>
            e.fromBlockId !== first.id &&
            e.fromBlockId !== second.id &&
            e.toBlockId !== first.id &&
            e.toBlockId !== second.id,
        );
        if (firstIn) edges.push({ ...firstIn, toBlockId: second.id });
        edges.push({
          id: id(),
          fromBlockId: second.id,
          fromPortId: ports(second)[0]!.id,
          toBlockId: first.id,
        });
        if (secondOut)
          edges.push({
            ...secondOut,
            fromBlockId: first.id,
            fromPortId: ports(first)[0]!.id,
          });
        if (entry === first.id) entry = second.id;
        break;
      }
    }
    const graph =
      command.type === "layout"
        ? before.graph
        : refreshConversationDrafts(
            { ...before.graph, blocks, edges, entryBlockId: entry },
            source,
          );
    return validateSceneDocument(
      { graph, layout: { ...before.layout, nodes: positions } },
      source,
    );
  } catch (error) {
    if (error instanceof NarrativeFault)
      return { ok: false, diagnostics: [diagnostic(error.code)] };
    throw error;
  }
}
// All qualified addresses are structured data. User text is never rewritten.
export function remapAddresses(
  value: DeepReadonly<JsonValue>,
  fromScene: string,
  toChapter: string,
  toScene: string,
  ids: ReadonlyMap<string, string>,
): JsonValue {
  if (Array.isArray(value))
    return value.map((item) =>
      remapAddresses(item, fromScene, toChapter, toScene, ids),
    );
  if (value && typeof value === "object") {
    const object = Object.fromEntries(
      Object.entries(value).map(([key, v]) => [
        key,
        remapAddresses(v, fromScene, toChapter, toScene, ids),
      ]),
    );
    if (
      object.sceneId === fromScene &&
      typeof object.blockId === "string" &&
      ids.has(object.blockId)
    )
      return {
        ...object,
        chapterId: toChapter,
        sceneId: toScene,
        blockId: ids.get(object.blockId)!,
      };
    return object;
  }
  return value;
}
