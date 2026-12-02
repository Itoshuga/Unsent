import type {
  BlockContext,
  BlockEffect,
  BlockOutcome,
  PreparedBlock,
  ResumeInput,
} from "../blocks/contracts";
import {
  diagnostic,
  NarrativeFault,
  type BlockAddress,
  type Diagnostic,
  type Result,
} from "../shared/diagnostics";
import { canonicalJson, freezeData, parseData } from "../shared/json";
import {
  conversationScope,
  conversationJumpEntries,
} from "../story/conversation-flow";
import { addressKey } from "../story/identifiers";
import {
  definitionReference,
  initialVariables,
  readVariable,
  valueMatches,
  variableKey,
} from "../story/variables";
import type { NarrativeContent } from "./content";
import type { EventPayload, NarrativeEvent, Transition } from "./events";
import { drawRandom } from "./random";
import { reduceEvent } from "./reducer";
import {
  commandSchema,
  ENGINE_VERSION,
  initializeSchema,
  outcomeSchema,
  type Clock,
  type Command,
  type InitializeOptions,
  type NarrativeState,
} from "./schema";

export type Decision =
  | Transition
  | {
      readonly kind: "duplicate";
      readonly state: NarrativeState;
      readonly events: readonly [];
    }
  | { readonly kind: "rejected"; readonly diagnostics: readonly Diagnostic[] };

export function initialize(
  content: NarrativeContent,
  input: InitializeOptions,
): Result<NarrativeState> {
  const parsed = parseData(initializeSchema, input);
  if (!parsed.ok) return parsed;
  const options = parsed.value;
  if (options.startAt && options.mode !== "simulation")
    return {
      ok: false,
      diagnostics: [diagnostic("simulation.start_forbidden")],
    };
  const cursor = options.startAt ?? content.story.entryPoint;
  if (!content.hasAddress(cursor))
    return { ok: false, diagnostics: [diagnostic("content.address_missing")] };
  let activeConversationId: string | null = null;
  if (options.startAt) {
    const graphs = content.story.chapters.flatMap((chapter) =>
      chapter.scenes.map((scene) => scene.graph),
    );
    const entries = conversationJumpEntries(graphs, [content.story.entryPoint]);
    const scope = conversationScope(
      content.scene(cursor.sceneId).graph,
      cursor.blockId,
      entries.get(cursor.sceneId),
    );
    if (!scope.unscoped && scope.conversationIds.length === 1)
      activeConversationId = scope.conversationIds[0]!;
  }
  return {
    ok: true,
    value: freezeData({
      stateVersion: 1,
      engineVersion: ENGINE_VERSION,
      runId: options.runId,
      storyId: content.story.storyId,
      releaseId: content.releaseId,
      draftRevision: content.story.draftRevision,
      mode: options.mode,
      status: "running",
      revision: 0,
      lastSequence: 0,
      clock: options.clock,
      cursor,
      visits: {},
      automaticSteps: 0,
      automaticStepLimit: options.automaticStepLimit,
      variables: initialVariables(content.story.variables, cursor.sceneId),
      activeConversationId,
      openedConversationIds: activeConversationId ? [activeConversationId] : [],
      conversations: Object.fromEntries(
        content.story.conversations.map(({ id }) => [id, []]),
      ),
      choices: {},
      endings: [],
      wait: null,
      paused: null,
      continuationId: null,
      error: null,
      randomState: options.seed,
      receipts: {},
    }),
  };
}

function identityMatches(
  state: NarrativeState,
  content: NarrativeContent,
): boolean {
  return (
    state.engineVersion === ENGINE_VERSION &&
    state.stateVersion === 1 &&
    state.storyId === content.story.storyId &&
    state.releaseId === content.releaseId &&
    state.draftRevision === content.story.draftRevision
  );
}
function observedClock(state: NarrativeState, clock: Clock): Clock {
  if (clock.activeTimeMs < state.clock.activeTimeMs)
    throw new NarrativeFault("clock.active_reversed");
  // A wall-clock correction must not make an already-observed deadline go backwards.
  return {
    wallTimeMs: Math.max(state.clock.wallTimeMs, clock.wallTimeMs),
    activeTimeMs: clock.activeTimeMs,
  };
}
function guard(
  state: NarrativeState,
  command: Command,
  clock: Clock,
  guardContent: NarrativeContent,
): void {
  if (command.type === "simulation.variable") {
    if (state.mode !== "simulation" || state.status !== "paused")
      throw new NarrativeFault("simulation.variable_forbidden");
    validateEffect(
      {
        type: "variable.changed",
        reference: command.reference,
        value: command.value,
      },
      state,
      guardContent,
    );
    return;
  }
  if (command.type === "advance") {
    if (state.status !== "running")
      throw new NarrativeFault("command.invalid_status");
    return;
  }
  if (command.type === "pause") {
    if (state.status !== "running" && state.status !== "waiting")
      throw new NarrativeFault("command.invalid_status");
    return;
  }
  if (command.type === "resume") {
    if (state.status !== "paused")
      throw new NarrativeFault("command.invalid_status");
    return;
  }
  const wait = state.wait;
  if (state.status !== "waiting" || !wait || wait.id !== command.waitId)
    throw new NarrativeFault("wait.stale");
  if (command.type === "choose") {
    if (
      wait.instruction.kind !== "choice" ||
      !wait.instruction.options.some(({ id }) => id === command.optionId)
    )
      throw new NarrativeFault("choice.option_unavailable");
  } else {
    if (wait.instruction.kind !== "delay" || wait.dueAt === null)
      throw new NarrativeFault("wait.wrong_kind");
    const now =
      wait.instruction.mode === "active"
        ? clock.activeTimeMs
        : clock.wallTimeMs;
    if (now < wait.dueAt) throw new NarrativeFault("wait.not_due");
  }
}

function validateEffect(
  effect: BlockEffect,
  state: NarrativeState,
  content: NarrativeContent,
): void {
  if (effect.type === "conversation.opened") {
    if (!content.index.conversations.has(effect.conversationId))
      throw new NarrativeFault("conversation.missing");
  } else if (effect.type === "message.added") {
    if (
      !content.index.conversations
        .get(effect.conversationId)
        ?.participantIds.includes(effect.senderId)
    )
      throw new NarrativeFault("message.invalid_participant");
    if (
      effect.attachment &&
      !content.index.assets
        .get(effect.attachment.assetId)
        ?.mimeType.startsWith("image/")
    )
      throw new NarrativeFault("asset.image_missing");
  } else if (effect.type === "variable.changed") {
    readVariable(state.variables, effect.reference, state.cursor.sceneId);
    const definition = content.story.variables.find(
      (item) =>
        variableKey(definitionReference(item)) ===
        variableKey(effect.reference),
    );
    if (!definition || !valueMatches(definition, effect.value))
      throw new NarrativeFault("variable.invalid_value");
  } else if (effect.type === "choice.selected") {
    if (
      state.wait?.id !== effect.waitId ||
      state.wait.instruction.kind !== "choice" ||
      !state.wait.instruction.options.some(
        ({ id }) => id === effect.optionId,
      ) ||
      state.choices[effect.waitId]
    )
      throw new NarrativeFault("choice.invalid_effect");
  } else {
    const draw = drawRandom(state.randomState);
    if (
      draw.previousState !== effect.previousState ||
      draw.nextState !== effect.nextState ||
      draw.value !== effect.value
    )
      throw new NarrativeFault("random.invalid_draw");
  }
}

export function decide(
  state: NarrativeState,
  input: unknown,
  content: NarrativeContent,
): Decision {
  const parsed = parseData(commandSchema, input);
  if (!parsed.ok) return { kind: "rejected", diagnostics: parsed.diagnostics };
  const command = freezeData(parsed.value);
  const reject = (code: string): Decision => ({
    kind: "rejected",
    diagnostics: [diagnostic(code)],
  });
  if (!identityMatches(state, content))
    return reject("content.incompatible_identity");
  if (command.runId !== state.runId) return reject("command.wrong_run");
  const fingerprint = canonicalJson(command);
  if (fingerprint.length > 4096) return reject("command.too_large");
  const receipt = state.receipts[command.commandId];
  if (receipt)
    return receipt.fingerprint === fingerprint
      ? { kind: "duplicate", state, events: [] }
      : reject("command.id_reused");
  if (command.expectedRevision !== state.revision)
    return reject("command.stale_revision");
  if (
    state.revision >= Number.MAX_SAFE_INTEGER ||
    state.lastSequence > Number.MAX_SAFE_INTEGER - 1000
  )
    return reject("execution.sequence_exhausted");
  let clock: Clock;
  try {
    clock = observedClock(state, command.clock);
    guard(state, command, clock, content);
  } catch (error) {
    return reject(
      error instanceof NarrativeFault ? error.code : "command.invalid",
    );
  }

  let current = state;
  let batch = { visits: { ...state.visits } };
  let executionId: string | null = null;
  let faultAddress = state.cursor;
  const events: NarrativeEvent[] = [];
  const emit = (payload: EventPayload): void => {
    const sequence = current.lastSequence + 1;
    const event = freezeData({
      eventVersion: 1 as const,
      id: `${state.runId}:${command.commandId}:${events.length + 1}`,
      runId: state.runId,
      releaseId: state.releaseId,
      sequence,
      commandId: command.commandId,
      executionId,
      payload,
    });
    current = reduceEvent(current, event, content, batch);
    events.push(event);
  };
  const context = (): BlockContext =>
    freezeData({
      address: current.cursor,
      executionId: executionId!,
      visit: current.visits[addressKey(current.cursor)] ?? 0,
      variables: current.variables,
      playerCharacterId: content.story.settings.playerCharacterId,
      activeConversationId: current.activeConversationId,
      wait: current.wait,
      randomState: current.randomState,
    });
  function applyOutcome(
    raw: BlockOutcome,
    block: PreparedBlock,
    resuming: boolean,
  ): boolean {
    const result = parseData(outcomeSchema, raw);
    if (!result.ok) throw new NarrativeFault("block.invalid_outcome");
    const outcome = result.value;
    const control = outcome.control;
    let target: BlockAddress | null = null;
    if (control.kind === "continue") {
      const targetId = content
        .scene(current.cursor.sceneId)
        .connections.get(`${current.cursor.blockId}:${control.portId}`);
      if (!block.ports.some(({ id }) => id === control.portId) || !targetId)
        throw new NarrativeFault("block.invalid_output");
      target = { ...current.cursor, blockId: targetId };
    } else if (control.kind === "jump") {
      if (!content.hasAddress(control.target))
        throw new NarrativeFault("content.address_missing");
      target = control.target;
    }
    for (const effect of outcome.effects) {
      validateEffect(effect, current, content);
      emit(effect);
    }
    if (resuming) {
      const instruction = current.wait!.instruction;
      emit({
        type: "wait.closed",
        meaningful: instruction.kind === "choice" || instruction.durationMs > 0,
      });
    }
    if (target)
      emit({
        type: "position.changed",
        target,
        ...(control.kind === "jump" && current.activeConversationId
          ? { jump: true as const }
          : {}),
      });
    else if (control.kind === "wait") {
      const instruction = control.instruction;
      if (
        instruction.kind === "choice" &&
        (new Set(instruction.options.map(({ id }) => id)).size !==
          instruction.options.length ||
          !content.index.conversations
            .get(instruction.conversationId)
            ?.participantIds.includes(content.story.settings.playerCharacterId))
      )
        throw new NarrativeFault("choice.invalid_wait");
      const dueAt =
        instruction.kind === "choice"
          ? null
          : (instruction.mode === "active"
              ? current.clock.activeTimeMs
              : current.clock.wallTimeMs) + instruction.durationMs;
      if (dueAt !== null && !Number.isSafeInteger(dueAt))
        throw new NarrativeFault("clock.overflow");
      emit({
        type: "wait.opened",
        wait: {
          id: `${executionId}:wait:${current.lastSequence + 1}`,
          address: current.cursor,
          executionId: executionId!,
          instruction,
          dueAt,
        },
      });
    } else if (control.kind === "finish")
      emit({ type: "story.ended", endingId: control.endingId });
    else if (control.kind === "await-content")
      emit({
        type: "chapter.awaiting",
        continuationId: control.continuationId,
      });
    return outcome.effects.length > 0 || control.kind !== "continue";
  }
  try {
    emit({ type: "clock.updated", clock });
    if (command.type === "simulation.variable")
      emit({
        type: "variable.changed",
        reference: command.reference,
        value: command.value,
      });
    else if (command.type === "pause") emit({ type: "run.paused" });
    else if (command.type === "resume") emit({ type: "run.resumed" });
    else if (command.type === "choose" || command.type === "wake") {
      const wait = current.wait!;
      executionId = wait.executionId;
      const block = content
        .scene(current.cursor.sceneId)
        .blocks.get(current.cursor.blockId);
      if (!block) throw new NarrativeFault("content.block_missing");
      const resume: ResumeInput =
        command.type === "choose"
          ? { kind: "choice", optionId: command.optionId }
          : { kind: "delay" };
      applyOutcome(block.resume(context(), resume), block, true);
    } else {
      for (let step = 0; step < command.maxSteps; step++) {
        faultAddress = current.cursor;
        if (current.automaticSteps >= current.automaticStepLimit)
          throw new NarrativeFault("execution.loop_budget_exceeded");
        const block = content
          .scene(current.cursor.sceneId)
          .blocks.get(current.cursor.blockId);
        if (!block) throw new NarrativeFault("content.block_missing");
        const previousVisit = current.visits[addressKey(current.cursor)] ?? 0;
        if (previousVisit >= Number.MAX_SAFE_INTEGER)
          throw new NarrativeFault("execution.visit_exhausted");
        const visit = previousVisit + 1;
        executionId = `${state.runId}:main:${addressKey(current.cursor)}:${visit}`;
        emit({ type: "block.visited", address: current.cursor, visit });
        if (applyOutcome(block.execute(context()), block, false)) break;
      }
    }
  } catch (error) {
    // Discard the whole proposed batch, including successful earlier effects.
    current = state;
    batch = { visits: { ...state.visits } };
    events.length = 0;
    executionId = null;
    emit({ type: "clock.updated", clock });
    emit({
      type: "execution.failed",
      code: error instanceof NarrativeFault ? error.code : "block.exception",
      address: faultAddress,
    });
  }
  emit({ type: "command.completed", fingerprint });
  return freezeData({ kind: "accepted", state: current, events });
}

export { identityMatches };
