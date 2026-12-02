import { z } from "zod";
import { addressSchema, identifierSchema } from "../story/identifiers";
import { referenceSchema, valueTypeSchema } from "../story/variables";
import type { DeepReadonly } from "../shared/json";

export const ENGINE_VERSION = "1.0.0" as const;
export const safeInteger = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);
export const clockSchema = z.strictObject({
  wallTimeMs: safeInteger,
  activeTimeMs: safeInteger,
});
export const waitInstructionSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("choice"),
    conversationId: identifierSchema,
    options: z
      .array(
        z.strictObject({
          id: identifierSchema,
          text: z.string().min(1).max(8000),
        }),
      )
      .min(1)
      .max(100),
  }),
  z.strictObject({
    kind: z.literal("delay"),
    durationMs: safeInteger.max(31_536_000_000),
    mode: z.enum(["elapsed", "active"]),
  }),
]);
export const waitSchema = z.strictObject({
  id: z.string().min(1).max(1024),
  address: addressSchema,
  executionId: z.string().min(1).max(1024),
  instruction: waitInstructionSchema,
  dueAt: safeInteger.nullable(),
});
const primitiveSchema = z.union([
  z.boolean(),
  z.number().finite(),
  z.string().max(8000),
]);
export const attachmentSchema = z.strictObject({
  kind: z.literal("image"),
  assetId: identifierSchema,
  altText: z.string().min(1).max(500),
});
export const effectSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("conversation.opened"),
    conversationId: identifierSchema,
  }),
  z.strictObject({
    type: z.literal("message.added"),
    conversationId: identifierSchema,
    senderId: identifierSchema,
    text: z.string().min(1).max(8000),
    attachment: attachmentSchema.optional(),
  }),
  z.strictObject({
    type: z.literal("variable.changed"),
    reference: referenceSchema,
    value: primitiveSchema,
  }),
  z.strictObject({
    type: z.literal("choice.selected"),
    waitId: z.string().min(1).max(1024),
    optionId: identifierSchema,
  }),
  z.strictObject({
    type: z.literal("random.drawn"),
    previousState: z.number().int().min(1).max(0xffffffff),
    nextState: z.number().int().min(1).max(0xffffffff),
    value: z.number().min(0).lt(1),
  }),
]);
export const outcomeSchema = z.strictObject({
  effects: z.array(effectSchema).max(100),
  control: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("continue"), portId: identifierSchema }),
    z.strictObject({ kind: z.literal("jump"), target: addressSchema }),
    z.strictObject({
      kind: z.literal("wait"),
      instruction: waitInstructionSchema,
    }),
    z.strictObject({ kind: z.literal("finish"), endingId: identifierSchema }),
    z.strictObject({
      kind: z.literal("await-content"),
      continuationId: identifierSchema,
    }),
  ]),
});
const commandBase = {
  commandId: identifierSchema,
  runId: z.uuid(),
  expectedRevision: safeInteger,
  clock: clockSchema,
};
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...commandBase,
    type: z.literal("advance"),
    maxSteps: z.number().int().min(1).max(100).default(100),
  }),
  z.strictObject({
    ...commandBase,
    type: z.literal("choose"),
    waitId: z.string().min(1).max(1024),
    optionId: identifierSchema,
  }),
  z.strictObject({
    ...commandBase,
    type: z.literal("wake"),
    waitId: z.string().min(1).max(1024),
  }),
  z.strictObject({
    ...commandBase,
    type: z.literal("simulation.variable"),
    reference: referenceSchema,
    value: primitiveSchema,
  }),
  z.strictObject({ ...commandBase, type: z.literal("pause") }),
  z.strictObject({ ...commandBase, type: z.literal("resume") }),
]);
export type Command = DeepReadonly<z.infer<typeof commandSchema>>;
export type Clock = DeepReadonly<z.infer<typeof clockSchema>>;
export const messageSchema = z.strictObject({
  id: z.string().min(1).max(1024),
  sequence: safeInteger.positive(),
  senderId: identifierSchema,
  text: z.string().min(1).max(8000),
  attachment: attachmentSchema.optional(),
});
export const stateSchema = z.strictObject({
  stateVersion: z.literal(1),
  engineVersion: z.literal(ENGINE_VERSION),
  runId: z.uuid(),
  storyId: z.uuid(),
  releaseId: z.uuid(),
  draftRevision: safeInteger,
  mode: z.enum(["play", "simulation"]),
  status: z.enum([
    "running",
    "waiting",
    "paused",
    "awaiting-content",
    "completed",
    "error",
  ]),
  revision: safeInteger,
  lastSequence: safeInteger,
  clock: clockSchema,
  cursor: addressSchema,
  automaticStepLimit: z.number().int().min(1).max(10_000),
  visits: z.record(z.string(), safeInteger.positive()),
  automaticSteps: safeInteger.max(10_001),
  variables: z.record(
    z.string(),
    z.strictObject({ type: valueTypeSchema, value: primitiveSchema }),
  ),
  // Checkpoints written before conversation.start contain neither field.
  activeConversationId: identifierSchema.nullable().default(null),
  openedConversationIds: z.array(identifierSchema).max(1000).default([]),
  conversations: z.record(identifierSchema, z.array(messageSchema)),
  choices: z.record(z.string(), identifierSchema),
  endings: z.array(identifierSchema),
  wait: waitSchema.nullable(),
  paused: z
    .strictObject({
      status: z.enum(["running", "waiting"]),
      clock: clockSchema,
    })
    .nullable(),
  continuationId: identifierSchema.nullable(),
  error: z
    .strictObject({ code: z.string().min(1).max(160), address: addressSchema })
    .nullable(),
  randomState: z.number().int().min(1).max(0xffffffff),
  receipts: z.record(
    identifierSchema,
    z.strictObject({
      fingerprint: z.string().min(1).max(4096),
      revision: safeInteger.positive(),
      lastSequence: safeInteger.positive(),
    }),
  ),
});
export type NarrativeState = DeepReadonly<z.infer<typeof stateSchema>>;

export const initializeSchema = z.strictObject({
  runId: z.uuid(),
  mode: z.enum(["play", "simulation"]),
  seed: z.number().int().min(1).max(0xffffffff),
  clock: clockSchema,
  startAt: addressSchema.optional(),
  automaticStepLimit: z.number().int().min(1).max(10_000).default(10_000),
});
export type InitializeOptions = z.input<typeof initializeSchema>;
