import type { SceneDocument } from "./schema";
export function fingerprint(value: unknown): string {
  return JSON.stringify(value);
}
/** Immutable snapshots share definitions; the serialized budget bounds retained history. */
export class SceneHistory {
  private past: SceneDocument[] = [];
  private future: SceneDocument[] = [];
  constructor(
    public present: SceneDocument,
    private readonly maxBytes = 16 * 1024 * 1024,
  ) {}
  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
  push(next: SceneDocument, merge = false) {
    if (fingerprint(next) === fingerprint(this.present)) return false;
    if (!merge || !this.past.length) this.past.push(this.present);
    this.present = next;
    this.future = [];
    let bytes = this.past.reduce((n, s) => n + fingerprint(s).length * 2, 0);
    while (
      this.past.length > 1 &&
      (bytes > this.maxBytes || this.past.length > 100)
    ) {
      bytes -= fingerprint(this.past.shift()).length * 2;
    }
    return true;
  }
  private restore(
    from: SceneDocument[],
    to: SceneDocument[],
    valid: (document: SceneDocument) => boolean,
  ) {
    while (from.length) {
      const next = from.pop()!;
      if (!valid(next)) continue;
      to.push(this.present);
      this.present = next;
      return true;
    }
    return false;
  }
  undo(valid: (document: SceneDocument) => boolean = () => true) {
    return this.restore(this.past, this.future, valid);
  }
  redo(valid: (document: SceneDocument) => boolean = () => true) {
    return this.restore(this.future, this.past, valid);
  }
}
