import {
  decide,
  prepareContent,
  builtinRegistry,
  type Command,
  type NarrativeEvent,
  type Clock,
} from "@/core";
import { deferredConversations } from "../model/source";
import { readConversation, type PhoneState } from "../model/phone";
import type { LocalRun, RunRepository } from "../ports/run-repository";
type Action = Command extends infer C
  ? C extends Command
    ? Omit<C, "commandId" | "runId" | "expectedRevision" | "clock">
    : never
  : never;
export class PlayerSession {
  private listeners = new Set<() => void>();
  private closed = false;
  private pending: LocalRun | null = null;
  private pendingEvents: readonly NarrativeEvent[] = [];
  private view: {
    run: LocalRun;
    busy: boolean;
    error: string | null;
    events: readonly NarrativeEvent[];
  };
  readonly content;
  private readonly deferred: ReadonlySet<string>;
  constructor(
    run: LocalRun,
    private repository: RunRepository,
    private id: () => string,
  ) {
    const content = prepareContent(
      run.source.story,
      run.releaseId,
      builtinRegistry,
    );
    if (!content.ok) throw Error("incompatible");
    this.content = content.value;
    this.deferred = run.source.deferredConversationIds
      ? new Set(run.source.deferredConversationIds)
      : deferredConversations(run.source.story.chapters);
    this.view = { run, busy: false, error: null, events: [] };
  }
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  getSnapshot = () => this.view;
  private publish(patch: Partial<typeof this.view>) {
    this.view = { ...this.view, ...patch };
    for (const fn of this.listeners) fn();
  }
  close() {
    this.closed = true;
  }
  async command(action: Action, clock: Clock) {
    if (this.closed || this.view.busy || this.view.error) return false;
    const { run } = this.view;
    const decision = decide(
      run.state,
      {
        ...action,
        clock,
        commandId: this.id(),
        runId: run.state.runId,
        expectedRevision: run.state.revision,
      },
      this.content,
    );
    if (decision.kind === "rejected") {
      this.publish({ error: decision.diagnostics[0]?.code ?? "invalid" });
      return false;
    }
    if (decision.kind === "duplicate") return true;
    return this.persist(
      {
        ...run,
        state: decision.state,
        observedClock: clock,
        version: run.version + 1,
        updatedAt: clock.wallTimeMs,
      },
      decision.events,
    );
  }
  async checkpoint(clock: Clock) {
    if (this.closed || this.view.busy || this.view.error) return false;
    return this.persist(
      {
        ...this.view.run,
        observedClock: clock,
        version: this.view.run.version + 1,
      },
      [],
    );
  }
  async phone(phone: PhoneState) {
    if (this.closed || this.view.busy || this.view.error) return false;
    return this.persist(
      { ...this.view.run, phone, version: this.view.run.version + 1 },
      [],
    );
  }
  get visibleConversations() {
    const { state, source } = this.view.run;
    const opened = new Set(state.openedConversationIds);
    const choice =
      state.wait?.instruction.kind === "choice"
        ? state.wait.instruction.conversationId
        : null;
    return source.story.conversations.filter(
      (c) =>
        !this.deferred.has(c.id) ||
        opened.has(c.id) ||
        c.id === choice ||
        !!state.conversations[c.id]?.length,
    );
  }
  async openConversation(id: string) {
    if (!this.visibleConversations.some((c) => c.id === id)) return false;
    return this.phone(
      readConversation(this.view.run.phone, this.view.run.state, id),
    );
  }
  private async persist(next: LocalRun, events: readonly NarrativeEvent[]) {
    this.pending = next;
    this.pendingEvents = events;
    this.publish({ busy: true });
    try {
      await this.repository.commit(this.view.run.version, next, events);
      if (this.closed) return false;
      this.pending = null;
      this.pendingEvents = [];
      this.publish({ run: next, busy: false, error: null, events });
      return true;
    } catch (error) {
      this.publish({
        busy: false,
        error:
          error instanceof Error && error.message === "conflict"
            ? "conflict"
            : "storage",
      });
      return false;
    }
  }
  async retry() {
    if (
      this.closed ||
      !this.pending ||
      this.view.busy ||
      this.view.error === "conflict"
    )
      return false;
    return this.persist(this.pending, this.pendingEvents);
  }
}
