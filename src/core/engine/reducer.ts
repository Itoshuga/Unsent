import { NarrativeFault } from "../shared/diagnostics";
import { addressKey } from "../story/identifiers";
import {
  definitionReference,
  initialVariables,
  variableKey,
} from "../story/variables";
import type { NarrativeContent } from "./content";
import type { NarrativeEvent } from "./events";
import type { NarrativeState } from "./schema";

// Internal reducer: external events are not accepted as trusted input. Use decide/restore.
export function reduceEvent(
  state: NarrativeState,
  event: NarrativeEvent,
  content: NarrativeContent,
  batch: { readonly visits: Record<string, number> },
): NarrativeState {
  if (
    event.runId !== state.runId ||
    event.releaseId !== state.releaseId ||
    event.sequence !== state.lastSequence + 1
  )
    throw new NarrativeFault("event.out_of_order");
  const payload = event.payload;
  let next: NarrativeState = { ...state, lastSequence: event.sequence };
  switch (payload.type) {
    case "clock.updated":
      next = { ...next, clock: payload.clock };
      break;
    case "block.visited":
      // This map is private to the proposed command, never shared with its input state.
      batch.visits[addressKey(payload.address)] = payload.visit;
      next = {
        ...next,
        visits: batch.visits,
        automaticSteps: state.automaticSteps + 1,
      };
      break;
    case "conversation.opened":
      next = {
        ...next,
        activeConversationId: payload.conversationId,
        openedConversationIds: state.openedConversationIds.includes(
          payload.conversationId,
        )
          ? state.openedConversationIds
          : [...state.openedConversationIds, payload.conversationId],
      };
      break;
    case "message.added":
      next = {
        ...next,
        conversations: {
          ...state.conversations,
          [payload.conversationId]: [
            ...(state.conversations[payload.conversationId] ?? []),
            {
              id: event.id,
              sequence: event.sequence,
              senderId: payload.senderId,
              text: payload.text,
              ...(payload.attachment ? { attachment: payload.attachment } : {}),
            },
          ],
        },
      };
      break;
    case "variable.changed":
      next = {
        ...next,
        variables: {
          ...state.variables,
          [variableKey(payload.reference)]: {
            type: state.variables[variableKey(payload.reference)]!.type,
            value: payload.value,
          },
        },
      };
      break;
    case "choice.selected":
      next = {
        ...next,
        choices: { ...state.choices, [payload.waitId]: payload.optionId },
      };
      break;
    case "random.drawn":
      next = { ...next, randomState: payload.nextState };
      break;
    case "position.changed": {
      let variables = state.variables;
      if (payload.target.sceneId !== state.cursor.sceneId) {
        const initialized = initialVariables(
          content.story.variables,
          payload.target.sceneId,
        );
        for (const definition of content.story.variables)
          if (definition.scope !== "scene") {
            const key = variableKey(definitionReference(definition));
            initialized[key] = state.variables[key]!;
          }
        variables = initialized;
      }
      next = {
        ...next,
        cursor: payload.target,
        variables,
        activeConversationId: payload.jump ? null : state.activeConversationId,
      };
      break;
    }
    case "wait.opened":
      next = { ...next, status: "waiting", wait: payload.wait };
      break;
    case "wait.closed":
      next = {
        ...next,
        status: "running",
        wait: null,
        automaticSteps: payload.meaningful ? 0 : state.automaticSteps,
      };
      break;
    case "run.paused": {
      if (state.status !== "running" && state.status !== "waiting")
        throw new NarrativeFault("command.invalid_status");
      next = {
        ...next,
        status: "paused",
        paused: { status: state.status, clock: state.clock },
      };
      break;
    }
    case "run.resumed": {
      if (!state.paused) throw new NarrativeFault("command.invalid_status");
      let wait = state.wait;
      if (
        wait?.instruction.kind === "delay" &&
        wait.instruction.mode === "active" &&
        wait.dueAt !== null
      ) {
        const dueAt =
          wait.dueAt +
          state.clock.activeTimeMs -
          state.paused.clock.activeTimeMs;
        if (!Number.isSafeInteger(dueAt))
          throw new NarrativeFault("clock.overflow");
        wait = { ...wait, dueAt };
      }
      next = { ...next, status: state.paused.status, paused: null, wait };
      break;
    }
    case "story.ended":
      next = {
        ...next,
        status: "completed",
        endings: [...state.endings, payload.endingId],
      };
      break;
    case "chapter.awaiting":
      next = {
        ...next,
        status: "awaiting-content",
        continuationId: payload.continuationId,
      };
      break;
    case "execution.failed":
      next = {
        ...next,
        status: "error",
        paused: null,
        error: { code: payload.code, address: payload.address },
      };
      break;
    case "command.completed":
      next = {
        ...next,
        revision: state.revision + 1,
        receipts: {
          ...state.receipts,
          [event.commandId]: {
            fingerprint: payload.fingerprint,
            revision: state.revision + 1,
            lastSequence: event.sequence,
          },
        },
      };
      break;
  }
  return next;
}
