import { describe, expect, it } from "vitest";
import { createDraft } from "@/domains/stories/model/create";
import { studioSceneFromDraft } from "./from-draft";
import { applyStudioCommand, ports } from "./commands";
import { copyBlocks, pasteBlocks } from "./clipboard";
import { sequencePath, arrangeGraph, sceneProblems } from "./projection";
import { writeMessages } from "./writing";
import { SceneHistory } from "./history";
import { validateSceneDocument } from "./validation";
import type { SceneDocument, StudioScene } from "./schema";
function fixture() {
  let ordinal = 0;
  const draft = createDraft(
    {
      storyId: "f856eff0-81d4-47b6-883e-29b49e847102",
      title: "World",
      language: "fr",
      playerName: "You",
      chapterTitle: "First",
      sceneTitle: "First scene",
    },
    () => `id-${++ordinal}`,
  );
  if (!draft.ok) throw new Error("Invalid fixture");
  const source = studioSceneFromDraft(
    draft.value,
    draft.value.chapters[0]!.scenes[0]!.id,
  );
  return {
    source,
    doc: { graph: source.scene.graph, layout: source.layout } as SceneDocument,
    id: () => `node-${++ordinal}`,
  };
}
const delay = (id: string) =>
  ({
    id,
    type: "delay",
    version: 1,
    config: { durationMs: 0, mode: "active" },
  }) as const;
function add(
  doc: SceneDocument,
  source: StudioScene,
  id: string,
  after?: { blockId: string; portId: string },
) {
  let edgeOrdinal = 0;
  const r = applyStudioCommand(
    doc,
    {
      type: "block.add",
      block: delay(id),
      position: { id, x: 0, y: 0 },
      ...(after ? { after } : {}),
    },
    source,
    () => `edge-${id}-${++edgeOrdinal}`,
  );
  if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));
  return r.value;
}
describe("shared Studio graph commands", () => {
  it("inserts in a linear sequence atomically and leaves the input unchanged", () => {
    const { source, doc, id } = fixture();
    const first = add(doc, source, "a"),
      second = add(first, source, "b", { blockId: "a", portId: "next" }),
      inserted = add(second, source, "c", { blockId: "a", portId: "next" });
    expect(sequencePath(inserted.graph, "a").ids).toEqual(["a", "c", "b"]);
    expect(second.graph.blocks).toHaveLength(2);
    expect(doc.graph.blocks).toHaveLength(0);
    expect(
      applyStudioCommand(
        inserted,
        { type: "connect", source: "a", port: "next", target: "b" },
        source,
        id,
      ).ok,
    ).toBe(false);
  });
  it("keeps canvas placement out of narrative data and supports one history in both views", () => {
    const { source, doc, id } = fixture();
    const first = add(doc, source, "a"),
      history = new SceneHistory(first);
    const moved = applyStudioCommand(
      first,
      { type: "layout", nodes: [{ id: "a", x: 400, y: 220 }] },
      source,
      id,
    );
    if (!moved.ok) throw new Error("invalid");
    expect(moved.value.graph).toEqual(first.graph);
    history.push(moved.value);
    expect(history.undo()).toBe(true);
    expect(history.present.layout).toEqual(first.layout);
    expect(history.redo()).toBe(true);
    expect(history.present.layout.nodes[0]?.x).toBe(400);
  });
  it("rejects invalid endpoints and deletion of a target used by another scene", () => {
    const { source, doc, id } = fixture();
    const first = add(doc, source, "a");
    const referenced = { ...source, incomingBlockIds: ["a"] };
    expect(
      applyStudioCommand(
        first,
        { type: "blocks.remove", ids: ["a"] },
        referenced,
        id,
      ).ok,
    ).toBe(false);
    expect(
      applyStudioCommand(
        first,
        { type: "connect", source: "a", port: "missing", target: "a" },
        source,
        id,
      ).ok,
    ).toBe(false);
    expect(
      applyStudioCommand(
        first,
        { type: "connect", source: "a", port: "next", target: "missing" },
        source,
        id,
      ).ok,
    ).toBe(false);
  });
  it("remaps selected blocks and internal links without copying external connections", () => {
    const { source, doc, id } = fixture();
    let current = add(doc, source, "a");
    current = add(current, source, "b", { blockId: "a", portId: "next" });
    current = add(current, source, "c", { blockId: "b", portId: "next" });
    const packet = copyBlocks(current, source, ["a", "b"]),
      result = pasteBlocks(current, packet, source, id);
    if (!result.ok) throw new Error("invalid");
    expect(result.value.graph.blocks).toHaveLength(5);
    expect(result.value.graph.edges).toHaveLength(3);
    const newNodes = result.value.graph.blocks.slice(3).map((b) => b.id);
    expect(result.value.graph.edges.at(-1)?.fromBlockId).toBe(newNodes[0]);
    expect(result.value.graph.edges.at(-1)?.toBlockId).toBe(newNodes[1]);
    expect(
      pasteBlocks(
        current,
        { ...packet, storyId: "b22775c0-b220-4c79-8fd8-bb0803fb1ed4" },
        source,
        id,
      ).ok,
    ).toBe(false);
  });
  it("pastes a group at a canvas coordinate while preserving distances and internal connections", () => {
    const { source, doc, id } = fixture();
    const path = add(add(doc, source, "a"), source, "b", {
      blockId: "a",
      portId: "next",
    });
    const packet = copyBlocks({ ...path, layout: doc.layout }, source, [
      "a",
      "b",
    ]);
    const pasted = pasteBlocks(path, packet, source, id, {
      position: { x: -120, y: 460 },
    });
    if (!pasted.ok) throw Error("Invalid paste");
    const [a, b] = pasted.value.layout.nodes.slice(-2);
    expect(a).toMatchObject({ x: -120, y: 460 });
    expect(b).toMatchObject({ x: 240, y: 460 });
    expect(sequencePath(pasted.value.graph, a!.id).ids).toEqual([a!.id, b!.id]);
    expect(sequencePath(pasted.value.graph, "a").ids).toEqual(["a", "b"]);
  });
  it("inserts a copied sequence in reading order and keeps unrelated branches independent", () => {
    const { source, doc, id } = fixture();
    const original = add(add(doc, source, "a"), source, "b", {
      blockId: "a",
      portId: "next",
    });
    const packet = copyBlocks(original, source, ["a", "b"]);
    // Blocks may be stored in a different order than their narrative path.
    const pasted = pasteBlocks(
      original,
      { ...packet, blocks: [...packet.blocks].reverse() },
      source,
      id,
      { afterBlockId: "a" },
    );
    if (!pasted.ok) throw Error("Invalid paste");
    const [newB, newA] = pasted.value.graph.blocks.slice(-2);
    expect(sequencePath(pasted.value.graph, "a").ids).toEqual([
      "a",
      newA!.id,
      newB!.id,
      "b",
    ]);
    const independent = pasteBlocks(
      original,
      { ...packet, edges: [] },
      source,
      id,
      { afterBlockId: "a" },
    );
    if (!independent.ok) throw Error("Invalid paste");
    expect(independent.value.graph.edges).toEqual(original.graph.edges);
    expect(independent.value.graph.blocks).toHaveLength(4);
  });
  it("reorders only an unambiguous linear segment", () => {
    const { source, doc, id } = fixture();
    let current = add(doc, source, "a");
    current = add(current, source, "b", { blockId: "a", portId: "next" });
    current = add(current, source, "c", { blockId: "b", portId: "next" });
    const swapped = applyStudioCommand(
      current,
      { type: "reorder", blockId: "b", direction: "up" },
      source,
      id,
    );
    if (!swapped.ok) throw new Error("invalid");
    expect(
      sequencePath(swapped.value.graph, swapped.value.graph.entryBlockId).ids,
    ).toEqual(["b", "a", "c"]);
    expect(
      applyStudioCommand(
        current,
        { type: "reorder", blockId: "b", direction: "up" },
        { ...source, incomingBlockIds: ["b"] },
        id,
      ).ok,
    ).toBe(false);
  });
  it("traverses real branch ports, stops cycles and arranges a thousand nodes without losing them", () => {
    const { source, doc, id } = fixture();
    let current = add(doc, source, "a");
    const loop = applyStudioCommand(
      current,
      { type: "connect", source: "a", port: "next", target: "a" },
      source,
      id,
    );
    if (!loop.ok) throw new Error("invalid");
    expect(sequencePath(loop.value.graph, "a").stop).toBe("cycle");
    expect(
      sceneProblems(loop.value.graph).some(
        (p) => p.code === "studio.cycle" && p.severity === "warning",
      ),
    ).toBe(true);
    const graph = {
      sceneId: source.scene.id,
      entryBlockId: "n-0",
      blocks: Array.from({ length: 1000 }, (_, i) => delay(`n-${i}`)),
      edges: Array.from({ length: 999 }, (_, i) => ({
        id: `e-${i}`,
        fromBlockId: `n-${i}`,
        fromPortId: "next",
        toBlockId: `n-${i + 1}`,
      })),
    };
    expect(arrangeGraph(graph)).toHaveLength(1000);
    expect(sequencePath(graph, "n-0").ids).toHaveLength(1000);
    expect(ports(graph.blocks[0]!)).toEqual([{ id: "next", required: true }]);
    current = { graph, layout: { version: 1, nodes: [], viewport: null } };
    expect(validateSceneDocument(current, source).ok).toBe(true);
  });
});

it("writes fifty messages atomically with the same graph as the canvas and rejects a partial oversized batch", () => {
  const { source, doc, id } = fixture();
  const player = source.context.characters[0]!;
  const context = {
    ...source,
    context: {
      ...source.context,
      characters: [player, { ...player, id: "emma", displayName: "Emma" }],
      conversations: [
        {
          id: "chat",
          title: "Chat",
          kind: "private" as const,
          participantIds: [player.id, "emma"],
        },
      ],
    },
  };
  const result = writeMessages(
    doc,
    context,
    {
      text: Array.from({ length: 50 }, (_, i) => `Message ${i}`).join("\n"),
      batch: true,
      conversationId: "chat",
      senderId: "emma",
    },
    id,
  );
  if (!result.ok) throw Error("writing invalid");
  expect(result.value.graph.blocks).toHaveLength(50);
  expect(result.value.graph.edges).toHaveLength(49);
  expect(
    sequencePath(result.value.graph, result.value.graph.entryBlockId).ids,
  ).toHaveLength(50);
  const history = new SceneHistory(doc);
  history.push(result.value);
  history.undo();
  expect(history.present.graph.blocks).toHaveLength(0);
  expect(
    writeMessages(
      doc,
      context,
      {
        text: Array(51).fill("Message").join("\n"),
        batch: true,
        conversationId: "chat",
        senderId: "emma",
      },
      id,
    ).ok,
  ).toBe(false);
  expect(doc.graph.blocks).toHaveLength(0);
});
