import { diagnostic, type Result } from "../shared/diagnostics";
import { canonicalJson, freezeData, parseData } from "../shared/json";
import { addressKey } from "../story/identifiers";
import {
  definitionReference,
  initialVariables,
  valueMatches,
  variableKey,
} from "../story/variables";
import type { NarrativeContent } from "./content";
import { identityMatches } from "./runtime";
import { commandSchema, stateSchema, type NarrativeState } from "./schema";

// Validates a complete v1 checkpoint. Disk transactions, journal recovery, authenticity
// and migrations between releases belong to the persistence coordinator (phase 6).
export function restoreState(
  input: unknown,
  content: NarrativeContent,
): Result<NarrativeState> {
  const parsed = parseData(stateSchema, input);
  if (!parsed.ok) return parsed;
  const state = freezeData(parsed.value);
  const invalid = (code: string): Result<NarrativeState> => ({
    ok: false,
    diagnostics: [diagnostic(code)],
  });
  if (!identityMatches(state, content))
    return invalid("content.incompatible_identity");
  if (state.automaticSteps > state.automaticStepLimit)
    return invalid("state.invalid_budget");
  if (
    !content.hasAddress(state.cursor) ||
    (state.error && !content.hasAddress(state.error.address))
  )
    return invalid("state.invalid_cursor");
  if (
    (state.status === "error") !== !!state.error ||
    (state.status === "paused") !== !!state.paused ||
    (state.status === "awaiting-content") !== !!state.continuationId
  )
    return invalid("state.invalid_status");
  const waiting =
    state.status === "waiting" || state.paused?.status === "waiting";
  if (waiting !== !!state.wait && state.status !== "error")
    return invalid("state.invalid_wait");
  if (
    state.status === "completed"
      ? state.endings.length !== 1
      : state.endings.length !== 0
  )
    return invalid("state.invalid_ending");
  const expected = initialVariables(
    content.story.variables,
    state.cursor.sceneId,
  );
  if (Object.keys(expected).length !== Object.keys(state.variables).length)
    return invalid("state.invalid_variables");
  for (const definition of content.story.variables) {
    const key = variableKey(definitionReference(definition));
    if (!(key in expected)) continue;
    const value = state.variables[key];
    if (
      !value ||
      value.type !== definition.type ||
      !valueMatches(definition, value.value)
    )
      return invalid("state.invalid_variables");
  }
  for (const key of Object.keys(state.visits)) {
    const [chapterId, sceneId, blockId] = key.split("/");
    if (
      !chapterId ||
      !sceneId ||
      !blockId ||
      !content.hasAddress({ chapterId, sceneId, blockId }) ||
      key.split("/").length !== 3
    )
      return invalid("state.invalid_visit");
  }
  if (state.wait) {
    const wait = state.wait;
    const visit = state.visits[addressKey(wait.address)];
    const executionId = `${state.runId}:main:${addressKey(wait.address)}:${visit}`;
    const creationSequence = Number(
      wait.id.slice(`${executionId}:wait:`.length),
    );
    if (
      canonicalJson(wait.address) !== canonicalJson(state.cursor) ||
      !visit ||
      executionId !== wait.executionId ||
      !wait.id.startsWith(`${executionId}:wait:`) ||
      !Number.isSafeInteger(creationSequence) ||
      creationSequence < 1 ||
      creationSequence > state.lastSequence ||
      !wait.id.endsWith(`:wait:${creationSequence}`)
    )
      return invalid("state.invalid_wait");
    if (
      (wait.instruction.kind === "choice") !== (wait.dueAt === null) ||
      state.choices[wait.id]
    )
      return invalid("state.invalid_wait");
    if (
      wait.instruction.kind === "choice" &&
      (new Set(wait.instruction.options.map(({ id }) => id)).size !==
        wait.instruction.options.length ||
        !content.index.conversations
          .get(wait.instruction.conversationId)
          ?.participantIds.includes(content.story.settings.playerCharacterId))
    )
      return invalid("state.invalid_wait");
  }
  if (
    state.paused &&
    (state.paused.clock.activeTimeMs > state.clock.activeTimeMs ||
      state.paused.clock.wallTimeMs > state.clock.wallTimeMs)
  )
    return invalid("state.invalid_clock");
  const opened = new Set(state.openedConversationIds);
  if (
    opened.size !== state.openedConversationIds.length ||
    state.openedConversationIds.some(
      (id) => !content.index.conversations.has(id),
    ) ||
    (state.activeConversationId !== null &&
      !opened.has(state.activeConversationId))
  )
    return invalid("state.invalid_conversations");
  const ids = new Set<string>();
  const sequences = new Set<number>();
  if (
    Object.keys(state.conversations).length !==
    content.story.conversations.length
  )
    return invalid("state.invalid_conversations");
  for (const definition of content.story.conversations) {
    const messages = state.conversations[definition.id];
    if (!messages) return invalid("state.invalid_conversations");
    let previousSequence = 0;
    for (const message of messages) {
      const [runId, commandId, ordinal, extra] = message.id.split(":");
      const receipt = commandId ? state.receipts[commandId] : undefined;
      if (
        (message.attachment &&
          !content.index.assets
            .get(message.attachment.assetId)
            ?.mimeType.startsWith("image/")) ||
        !definition.participantIds.includes(message.senderId) ||
        runId !== state.runId ||
        !receipt ||
        !ordinal ||
        extra !== undefined ||
        !/^[1-9][0-9]*$/.test(ordinal) ||
        !Number.isSafeInteger(Number(ordinal)) ||
        message.sequence >= receipt.lastSequence ||
        ids.has(message.id) ||
        sequences.has(message.sequence) ||
        message.sequence <= previousSequence ||
        message.sequence > state.lastSequence
      )
        return invalid("state.invalid_messages");
      previousSequence = message.sequence;
      ids.add(message.id);
      sequences.add(message.sequence);
    }
  }
  const receipts = Object.entries(state.receipts).sort(
    (a, b) => a[1].revision - b[1].revision,
  );
  if (receipts.length !== state.revision)
    return invalid("state.invalid_receipts");
  let lastSequence = 0;
  for (let index = 0; index < receipts.length; index++) {
    const entry = receipts[index];
    if (!entry) continue;
    const [commandId, receipt] = entry;
    let commandInput: unknown;
    try {
      commandInput = JSON.parse(receipt.fingerprint);
    } catch {
      return invalid("state.invalid_receipts");
    }
    const command = parseData(commandSchema, commandInput);
    if (
      !command.ok ||
      command.value.commandId !== commandId ||
      command.value.runId !== state.runId ||
      command.value.expectedRevision !== index ||
      canonicalJson(command.value) !== receipt.fingerprint ||
      receipt.revision !== index + 1 ||
      receipt.lastSequence <= lastSequence ||
      receipt.lastSequence > state.lastSequence
    )
      return invalid("state.invalid_receipts");
    lastSequence = receipt.lastSequence;
  }
  if (lastSequence !== state.lastSequence)
    return invalid("state.invalid_receipts");
  return { ok: true, value: state };
}
