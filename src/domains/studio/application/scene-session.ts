import type { DraftAsset } from "@/domains/stories/model/schema";
import type {
  SceneDocument,
  StudioScene,
  StudioContext,
  SaveScene,
} from "../model/schema";
import { validateSceneDocument } from "../model/validation";
import { SceneHistory } from "../model/history";
import { SceneSaveQueue, type RecoveryRecord } from "../model/save-queue";
import { applyStudioCommand, type StudioCommand } from "../model/commands";
import { pasteBlocks, type PastePlacement } from "../model/clipboard";
import type { SceneReceipt } from "../ports/scene-repository";
import { canonicalJson } from "@/core/shared/json";
export interface SessionPorts {
  id: () => string;
  now: () => number;
  send: (request: SaveScene) => Promise<SceneReceipt>;
  saveLocal: (record: RecoveryRecord) => Promise<void>;
  removeLocal: (sessionId: string) => Promise<void>;
}
export interface SessionView {
  document: SceneDocument;
  revision: number;
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  status: "ready" | "saving" | "offline" | "conflict" | "invalid";
  localError: boolean;
  localPending: boolean;
  version: number;
}
export class SceneSession {
  private closed = false;
  private resourceInFlight = false;
  private _source: StudioScene;
  get source() {
    return this._source;
  }
  private editGroup: { key: string; at: number } | null = null;
  finishEdit() {
    this.editGroup = null;
  }
  private history: SceneHistory;
  private queue: SceneSaveQueue;
  private listeners = new Set<() => void>();
  private inFlight: Promise<void> | null = null;
  private localWrites: Promise<void> = Promise.resolve();
  private status: SessionView["status"] = "ready";
  private localError = false;
  private pendingLocalWrites = 0;
  private view: SessionView;
  readonly sessionId: string;
  constructor(
    source: StudioScene,
    readonly ownerId: string,
    private ports: SessionPorts,
  ) {
    this._source = source;
    const document = { graph: source.scene.graph, layout: source.layout };
    this.history = new SceneHistory(document);
    this.queue = new SceneSaveQueue(document, source.context.revision);
    this.sessionId = ports.id();
    this.view = this.snapshot(0);
  }
  private snapshot(version: number): SessionView {
    return {
      document: this.history.present,
      revision: this.queue.revision,
      dirty: this.queue.dirty,
      canUndo: this.history.canUndo,
      canRedo: this.history.canRedo,
      status: this.status,
      localError: this.localError,
      localPending: this.pendingLocalWrites > 0,
      version,
    };
  }
  private publish() {
    this.view = this.snapshot(this.view.version + 1);
    for (const listener of this.listeners) listener();
  }
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  getSnapshot = () => this.view;
  close() {
    this.closed = true;
  }
  private checkpoint() {
    if (this.closed) return Promise.resolve();
    const raw = {
      version: 1,
      ownerId: this.ownerId,
      sessionId: this.sessionId,
      storyId: this.source.context.storyId,
      sceneId: this.source.scene.id,
      updatedAt: this.ports.now(),
      baseRevision: this.queue.revision,
      base: this.queue.base,
      document: this.queue.document,
      pending: this.queue.pending,
    };
    const data = JSON.parse(JSON.stringify(raw)) as RecoveryRecord;
    const dirty = this.queue.dirty;
    this.pendingLocalWrites++;
    this.localWrites = this.localWrites
      .then(() =>
        this.closed
          ? undefined
          : dirty
            ? this.ports.saveLocal(data)
            : this.ports.removeLocal(this.sessionId),
      )
      .catch(() => {
        if (!this.localError) {
          this.localError = true;
          this.publish();
        }
      })
      .finally(() => {
        this.pendingLocalWrites--;
        this.publish();
      });
    return this.localWrites;
  }
  private accept(document: SceneDocument, merge = false) {
    if (this.status === "invalid") this.status = "ready";
    this.history.push(document, merge);
    this.queue.edit(this.history.present);
    void this.checkpoint();
    this.publish();
  }
  command(command: StudioCommand, editKey?: string) {
    const result = applyStudioCommand(
      this.history.present,
      command,
      this.source,
      this.ports.id,
    );
    if (result.ok) {
      const at = this.ports.now(),
        merge =
          command.type === "block.update" &&
          !!editKey &&
          this.editGroup?.key === editKey &&
          at - this.editGroup.at < 1000;
      this.editGroup =
        editKey && command.type === "block.update"
          ? { key: editKey, at }
          : null;
      this.accept(result.value, merge);
    }
    return result;
  }
  paste(input: unknown, placement?: PastePlacement) {
    this.finishEdit();
    const result = pasteBlocks(
      this.history.present,
      input,
      this.source,
      this.ports.id,
      placement,
    );
    if (result.ok) this.accept(result.value);
    return result;
  }
  replace(document: SceneDocument) {
    this.finishEdit();
    const result = validateSceneDocument(document, this.source);
    if (result.ok) this.accept(result.value);
    return result;
  }
  private restoreHistory(direction: "undo" | "redo") {
    this.finishEdit();
    if (
      this.history[direction](
        (doc) => validateSceneDocument(doc, this.source).ok,
      )
    ) {
      this.queue.edit(this.history.present);
      void this.checkpoint();
    }
    this.publish();
  }
  undo() {
    this.restoreHistory("undo");
  }
  redo() {
    this.restoreHistory("redo");
  }
  restore(record: RecoveryRecord) {
    if (
      this.inFlight ||
      this.resourceInFlight ||
      record.ownerId !== this.ownerId ||
      record.storyId !== this.source.context.storyId ||
      record.sceneId !== this.source.scene.id
    )
      return false;
    const queue = SceneSaveQueue.recover(record);
    if (!queue || !validateSceneDocument(queue.document, this.source).ok)
      return false;
    this.queue = queue;
    this.history = new SceneHistory(queue.document);
    this.status = "ready";
    void this.checkpoint();
    this.publish();
    return true;
  }
  matches(record: RecoveryRecord) {
    return (
      !record.pending &&
      canonicalJson(record.document) === canonicalJson(this.queue.base)
    );
  }
  async flushPendingEdits() {
    await this.flush();
    // In-flight saves acknowledge their own snapshot. Send edits made since it started.
    if (this.status === "ready" && this.queue.dirty) await this.flush();
    await this.localWrites;
    return !this.closed && !this.queue.dirty && this.status === "ready";
  }
  private async resourceTransaction<T>(
    operation: (
      revision: number,
      source: StudioScene,
      document: SceneDocument,
    ) => Promise<{
      context: StudioContext | null;
      source?: StudioScene;
      value: T;
    }>,
  ): Promise<T> {
    if (this.closed || this.resourceInFlight) throw new Error("unavailable");
    if (!(await this.flushPendingEdits()) || this.resourceInFlight)
      throw new Error(this.status === "conflict" ? "conflict" : "unavailable");
    const baseRevision = this.queue.revision,
      base = this.queue.base;
    this.resourceInFlight = true;
    this.status = "saving";
    this.publish();
    try {
      const result = await operation(baseRevision, this.source, base);
      if (result.context === null) {
        if (this.queue.dirty) throw new Error("conflict");
        this.close();
        return result.value;
      }
      if (
        this.closed ||
        !Number.isSafeInteger(result.context.revision) ||
        result.context.revision < baseRevision ||
        result.context.storyId !== this.source.context.storyId
      )
        throw new Error("invalid");
      if (result.source) {
        const next = {
          graph: result.source.scene.graph,
          layout: result.source.layout,
        };
        if (canonicalJson(next) !== canonicalJson(base)) {
          if (this.queue.dirty) throw new Error("conflict");
          this.history = new SceneHistory(next);
          this.queue = new SceneSaveQueue(next, result.context.revision);
        }
        this._source = result.source;
      } else {
        this._source = { ...this.source, context: result.context };
      }
      this.queue.revision = result.context.revision;
      this.status = "ready";
      await this.checkpoint();
      return result.value;
    } catch (error) {
      this.status =
        error instanceof Error && error.message === "conflict"
          ? "conflict"
          : "ready";
      throw error;
    } finally {
      this.resourceInFlight = false;
      this.publish();
    }
  }
  importResource(
    upload: (
      revision: number,
      source: StudioScene,
      document: SceneDocument,
    ) => Promise<{ asset: DraftAsset; revision: number }>,
  ) {
    return this.resourceTransaction(async (revision, source, document) => {
      const result = await upload(revision, source, document);
      if (result.asset.state !== "ready") throw new Error("invalid");
      return {
        context: {
          ...source.context,
          revision: result.revision,
          assets: [
            ...source.context.assets.filter((a) => a.id !== result.asset.id),
            result.asset,
          ],
        },
        value: result.asset,
      };
    });
  }
  changeResources<T extends StudioScene | null>(
    change: (
      revision: number,
      source: StudioScene,
      document: SceneDocument,
    ) => Promise<T>,
    structure = false,
  ) {
    return this.resourceTransaction(async (revision, source, document) => {
      const result = await change(revision, source, document);
      if (!result) {
        if (!structure) throw new Error("conflict");
        return { context: null, value: result };
      }
      if (
        result.scene.id !== source.scene.id ||
        (!structure &&
          canonicalJson(result.scene.graph) !==
            canonicalJson(document.graph)) ||
        canonicalJson(result.layout) !== canonicalJson(document.layout)
      )
        throw new Error("conflict");
      return { context: result.context, source: result, value: result };
    });
  }
  flush = (): Promise<void> => {
    if (this.closed || this.resourceInFlight) return Promise.resolve();
    if (this.inFlight) return this.inFlight;
    if (this.status === "conflict" || this.status === "invalid")
      return Promise.resolve();
    const pending = this.queue.prepare(this.ports.id);
    if (!pending) return Promise.resolve();
    this.status = "saving";
    this.publish();
    this.inFlight = (async () => {
      await this.checkpoint();
      try {
        const receipt = await this.ports.send(pending.request);
        if (
          receipt.storyId !== this.source.context.storyId ||
          receipt.sceneId !== this.source.scene.id
        )
          throw new Error("invalid");
        this.queue.acknowledge(pending.request.commandId, receipt.revision);
        this.status = "ready";
      } catch (error) {
        const code = error instanceof Error ? error.message : "offline";
        this.status =
          code === "conflict"
            ? "conflict"
            : ["invalid", "referenced", "command_reused", "limit"].includes(
                  code,
                )
              ? "invalid"
              : "offline";
      }
      if (this.status === "invalid") this.queue.pending = null;
      await this.checkpoint();
      this.inFlight = null;
      this.publish();
    })();
    return this.inFlight;
  };
}
