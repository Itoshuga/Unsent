import type { SceneDocument, StudioScene, SaveScene } from "../model/schema";
import { validateSceneDocument } from "../model/validation";
import { SceneHistory } from "../model/history";
import { SceneSaveQueue, type RecoveryRecord } from "../model/save-queue";
import { applyStudioCommand, type StudioCommand } from "../model/commands";
import { pasteBlocks } from "../model/clipboard";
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
    readonly source: StudioScene,
    readonly ownerId: string,
    private ports: SessionPorts,
  ) {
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
  private accept(document: SceneDocument) {
    if (this.status === "invalid") this.status = "ready";
    this.history.push(document);
    this.queue.edit(this.history.present);
    void this.checkpoint();
    this.publish();
  }
  command(command: StudioCommand) {
    const result = applyStudioCommand(
      this.history.present,
      command,
      this.source,
      this.ports.id,
    );
    if (result.ok) this.accept(result.value);
    return result;
  }
  paste(input: unknown) {
    const result = pasteBlocks(
      this.history.present,
      input,
      this.source,
      this.ports.id,
    );
    if (result.ok) this.accept(result.value);
    return result;
  }
  replace(document: SceneDocument) {
    const result = validateSceneDocument(document, this.source);
    if (result.ok) this.accept(result.value);
    return result;
  }
  undo() {
    if (this.history.undo()) {
      this.queue.edit(this.history.present);
      void this.checkpoint();
      this.publish();
    }
  }
  redo() {
    if (this.history.redo()) {
      this.queue.edit(this.history.present);
      void this.checkpoint();
      this.publish();
    }
  }
  restore(record: RecoveryRecord) {
    if (
      this.inFlight ||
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
  flush = (): Promise<void> => {
    if (this.closed) return Promise.resolve();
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
