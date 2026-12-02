import { z } from "zod";
import { restoreState, type NarrativeEvent, type NarrativeState } from "@/core";
import { stateSchema, clockSchema, messageSchema } from "@/core/engine/schema";
import { canonicalJson } from "@/core/shared/json";
import { initialVariables } from "@/core/story/variables";
import { phoneSchema } from "@/domains/player/model/phone";
import { preparePlayer } from "@/domains/player/model/source";
import type { LocalRun } from "@/domains/player/ports/run-repository";
import {
  additiveCompatibility,
  type Release,
} from "@/domains/publication/model/release";
export const controlSchema = z.strictObject({
  // Preserve the wire shape of pre-conversation batches when retrying their receipts.
  // restoreState applies the engine defaults only after the control reaches the player.
  state: stateSchema.omit({ conversations: true }).extend({
    activeConversationId: stateSchema.shape.activeConversationId
      .removeDefault()
      .optional(),
    openedConversationIds: stateSchema.shape.openedConversationIds
      .removeDefault()
      .optional(),
  }),
  phone: phoneSchema,
  observedClock: clockSchema,
  updatedAt: z.number().int().nonnegative(),
});
export const messagesSchema = z
  .array(
    z.strictObject({
      conversationId: z.string().min(1).max(128),
      message: messageSchema,
    }),
  )
  .max(100000);
export type Control = z.infer<typeof controlSchema>;
export type MessageRow = z.infer<typeof messagesSchema>[number];
export interface OutboxBatch {
  id: string;
  key: string;
  runId: string;
  releaseId: string;
  parentId: string | null;
  control: Control;
  messages: MessageRow[];
  events: readonly NarrativeEvent[];
  localVersion: number;
  expectedHead: number;
}
export function controlOf(run: LocalRun): Control {
  const { conversations, ...state } = run.state;
  void conversations;
  return controlSchema.parse({
    state,
    phone: run.phone,
    observedClock: run.observedClock,
    updatedAt: run.updatedAt,
  });
}
export function messagesAfter(run: LocalRun, sequence: number): MessageRow[] {
  return Object.entries(run.state.conversations)
    .flatMap(([conversationId, messages]) =>
      messages
        .filter((m) => m.sequence > sequence)
        .map((message) => ({ conversationId, message })),
    )
    .sort((a, b) => a.message.sequence - b.message.sequence);
}
export function restoreCheckpoint(
  control: Control,
  messages: readonly MessageRow[],
  release: Release,
  ownerId: string,
  version: number,
): LocalRun {
  const content = preparePlayer(release.source, release.id);
  if (!content.ok) throw Error("incompatible");
  const conversations: Record<
    string,
    NarrativeState["conversations"][string][number][]
  > = Object.fromEntries(
    release.source.story.conversations.map((c) => [c.id, []]),
  );
  for (const row of messages) {
    if (!conversations[row.conversationId]) throw Error("incompatible");
    conversations[row.conversationId]!.push(row.message);
  }
  const restored = restoreState(
    { ...control.state, conversations },
    content.value,
  );
  if (
    !restored.ok ||
    restored.value.mode !== "play" ||
    control.observedClock.activeTimeMs < restored.value.clock.activeTimeMs ||
    control.observedClock.wallTimeMs < restored.value.clock.wallTimeMs
  )
    throw Error("incompatible");
  return {
    key: `${ownerId}:${release.story_id}:published:${control.state.runId}`,
    ownerId,
    releaseId: release.id,
    source: release.source,
    state: restored.value,
    observedClock: control.observedClock,
    phone: control.phone,
    version,
    updatedAt: control.updatedAt,
    published: true,
  };
}
/** An explicit fork rewrites structural run identities, never story text. */
export function forkRun(
  run: LocalRun,
  id: string,
  release?: Release,
): LocalRun {
  const old = run.state.runId,
    remap = (v: string) =>
      v.startsWith(old + ":") ? id + v.slice(old.length) : v;
  const state = structuredClone(run.state) as z.infer<typeof stateSchema>;
  state.runId = id;
  for (const messages of Object.values(state.conversations))
    for (const m of messages) m.id = remap(m.id);
  state.choices = Object.fromEntries(
    Object.entries(state.choices).map(([k, v]) => [remap(k), v]),
  );
  if (state.wait) {
    state.wait.id = remap(state.wait.id);
    state.wait.executionId = remap(state.wait.executionId);
  }
  for (const receipt of Object.values(state.receipts)) {
    const command = JSON.parse(receipt.fingerprint);
    command.runId = id;
    if (command.waitId) command.waitId = remap(command.waitId);
    receipt.fingerprint = canonicalJson(command);
  }
  let next = {
    ...run,
    key: `${run.ownerId}:${run.source.story.storyId}:published:${id}`,
    state,
    version: 0,
    parentRunId: old,
  };
  if (release) {
    if (!additiveCompatibility(run.source, release.source))
      throw Error("breaking_update");
    const target = state.continuationId
      ? release.continuations[state.continuationId]
      : null;
    if (state.status !== "awaiting-content" || !target)
      throw Error("continuation_missing");
    state.releaseId = release.id;
    state.draftRevision = release.source.story.draftRevision;
    state.cursor = target;
    state.status = "running";
    state.continuationId = null;
    state.activeConversationId = null;
    state.automaticSteps = 0;
    state.variables = {
      ...initialVariables(release.source.story.variables, target.sceneId),
      ...Object.fromEntries(
        Object.entries(state.variables).filter(
          ([k]) => !k.startsWith("scene:"),
        ),
      ),
    };
    state.conversations = Object.fromEntries(
      release.source.story.conversations.map((c) => [
        c.id,
        state.conversations[c.id] ?? [],
      ]),
    );
    next = { ...next, releaseId: release.id, source: release.source };
  }
  const prepared = preparePlayer(next.source, next.releaseId);
  if (!prepared.ok || !restoreState(state, prepared.value).ok)
    throw Error("incompatible");
  return next;
}
