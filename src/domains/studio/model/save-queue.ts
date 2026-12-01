import { z } from "zod";
import { canonicalJson, freezeData, parseData } from "@/core/shared/json";
import {
  saveSceneSchema,
  sceneDocumentSchema,
  type SceneDocument,
  type SaveScene,
} from "./schema";
export const pendingSaveSchema = z.strictObject({
  request: saveSceneSchema,
  document: sceneDocumentSchema,
});
export const recoverySchema = z.strictObject({
  version: z.literal(1),
  ownerId: z.uuid(),
  sessionId: z.uuid(),
  storyId: z.uuid(),
  sceneId: z.string(),
  updatedAt: z.number().int().nonnegative(),
  baseRevision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  base: sceneDocumentSchema,
  document: sceneDocumentSchema,
  pending: pendingSaveSchema.nullable(),
});
export type RecoveryRecord = z.infer<typeof recoverySchema>;
const equal = (a: unknown, b: unknown) => canonicalJson(a) === canonicalJson(b);
export class SceneSaveQueue {
  base: SceneDocument;
  document: SceneDocument;
  revision: number;
  pending: {
    readonly request: SaveScene;
    readonly document: SceneDocument;
  } | null = null;
  constructor(document: SceneDocument, revision: number) {
    this.base = document;
    this.document = document;
    this.revision = revision;
  }
  get dirty() {
    return this.pending !== null || !equal(this.base, this.document);
  }
  edit(document: SceneDocument) {
    this.document = document;
  }
  prepare(id: () => string) {
    if (this.pending) return this.pending;
    if (!this.dirty) return null;
    const request = saveSceneSchema.parse({
      commandId: id(),
      expectedRevision: this.revision,
      graph: equal(this.base.graph, this.document.graph)
        ? null
        : this.document.graph,
      layout: this.document.layout,
    });
    this.pending = { request, document: this.document };
    return this.pending;
  }
  acknowledge(commandId: string, revision: number) {
    if (
      !this.pending ||
      this.pending.request.commandId !== commandId ||
      revision !== this.pending.request.expectedRevision + 1
    )
      throw new Error("studio.receipt_invalid");
    this.base = this.pending.document;
    this.revision = revision;
    this.pending = null;
  }
  static recover(input: unknown) {
    const parsed = parseData(recoverySchema, input);
    if (!parsed.ok) return null;
    const r = parsed.value,
      p = r.pending;
    if (
      p &&
      (p.request.expectedRevision !== r.baseRevision ||
        !equal(p.document.graph, p.request.graph ?? r.base.graph) ||
        !equal(p.document.layout, p.request.layout))
    )
      return null;
    const queue = new SceneSaveQueue(freezeData(r.base), r.baseRevision);
    queue.document = freezeData(r.document);
    queue.pending = p
      ? { request: p.request, document: freezeData(p.document) }
      : null;
    return queue;
  }
}
