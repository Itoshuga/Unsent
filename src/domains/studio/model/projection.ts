import { diagnostic, type Diagnostic } from "@/core/shared/diagnostics";
import { ports } from "./commands";
import type { StudioGraph, SceneLayout } from "./schema";
export function sequencePath(graph: StudioGraph, start: string | null) {
  const nodes = new Map(graph.blocks.map((b) => [b.id, b])),
    outgoing = new Map<string, (typeof graph.edges)[number][]>(),
    incoming = new Map<string, number>();
  for (const e of graph.edges) {
    outgoing.set(e.fromBlockId, [...(outgoing.get(e.fromBlockId) ?? []), e]);
    incoming.set(e.toBlockId, (incoming.get(e.toBlockId) ?? 0) + 1);
  }
  const ids: string[] = [],
    seen = new Set<string>();
  let key = start,
    stop: "end" | "branch" | "merge" | "cycle" = "end",
    continuation: string | null = null;
  while (key && nodes.has(key)) {
    if (seen.has(key)) {
      stop = "cycle";
      continuation = key;
      break;
    }
    if (ids.length && (incoming.get(key) ?? 0) > 1) {
      stop = "merge";
      continuation = key;
      break;
    }
    seen.add(key);
    ids.push(key);
    const node = nodes.get(key)!;
    if (ports(node).length > 1) {
      stop = "branch";
      break;
    }
    key = outgoing.get(key)?.[0]?.toBlockId ?? null;
  }
  return { ids, stop, continuation };
}
export function arrangeGraph(graph: StudioGraph): SceneLayout["nodes"] {
  const nodes = new Map(graph.blocks.map((b) => [b.id, b])),
    outgoing = new Map<string, string[]>(),
    visited = new Set<string>(),
    columns = new Map<number, string[]>();
  for (const e of graph.edges)
    outgoing.set(e.fromBlockId, [
      ...(outgoing.get(e.fromBlockId) ?? []),
      e.toBlockId,
    ]);
  for (const start of [graph.entryBlockId, ...graph.blocks.map((b) => b.id)]) {
    if (!start || visited.has(start)) continue;
    const queue: [string, number][] = [[start, 0]];
    let head = 0;
    while (head < queue.length) {
      const [key, level] = queue[head++]!;
      if (visited.has(key) || !nodes.has(key)) continue;
      visited.add(key);
      columns.set(level, [...(columns.get(level) ?? []), key]);
      for (const next of outgoing.get(key) ?? [])
        if (!visited.has(next)) queue.push([next, level + 1]);
    }
  }
  return [...columns].flatMap(([level, ids]) => {
    let y = 48;
    return ids.map((id) => {
      const p = { id, x: level * 360 + 48, y };
      y += Math.max(180, 120 + ports(nodes.get(id)!).length * 30);
      return p;
    });
  });
}
export function sceneProblems(graph: StudioGraph): Diagnostic[] {
  const problems: Diagnostic[] = [],
    seen = new Set<string>(),
    out = new Map<string, string[]>();
  for (const edge of graph.edges)
    out.set(edge.fromBlockId, [
      ...(out.get(edge.fromBlockId) ?? []),
      edge.toBlockId,
    ]);
  const pending = graph.entryBlockId ? [graph.entryBlockId] : [];
  while (pending.length) {
    const id = pending.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    pending.push(...(out.get(id) ?? []));
  }
  if (!graph.entryBlockId) problems.push(diagnostic("studio.entry_required"));
  const linked = new Set(
    graph.edges.map((e) => `${e.fromBlockId}:${e.fromPortId}`),
  );
  for (const node of graph.blocks) {
    if (!seen.has(node.id))
      problems.push({
        ...diagnostic("studio.unreachable"),
        address: { chapterId: "", sceneId: graph.sceneId, blockId: node.id },
      });
    for (const port of ports(node))
      if (port.required && !linked.has(`${node.id}:${port.id}`))
        problems.push({
          ...diagnostic("studio.output_required", [port.id]),
          address: { chapterId: "", sceneId: graph.sceneId, blockId: node.id },
        });
  }
  return problems;
}
