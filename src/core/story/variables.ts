import { z } from "zod";
import { NarrativeFault } from "../shared/diagnostics";
import { identifierSchema } from "./identifiers";
import type { DeepReadonly } from "../shared/json";

export const valueTypeSchema = z.enum([
  "boolean",
  "integer",
  "decimal",
  "string",
  "enum",
]);
export type ValueType = z.infer<typeof valueTypeSchema>;
export type Primitive = boolean | number | string;
export interface TypedValue {
  readonly type: ValueType;
  readonly value: Primitive;
}
export const referenceSchema = z.discriminatedUnion("scope", [
  z.strictObject({ scope: z.literal("global"), variableId: identifierSchema }),
  z.strictObject({
    scope: z.literal("character"),
    ownerId: identifierSchema,
    variableId: identifierSchema,
  }),
  z.strictObject({
    scope: z.literal("scene"),
    ownerId: identifierSchema,
    variableId: identifierSchema,
  }),
]);
export type VariableReference = z.infer<typeof referenceSchema>;
export const variableSchema = z
  .strictObject({
    id: identifierSchema,
    name: z.string().trim().min(1).max(80),
    scope: z.enum(["global", "character", "scene"]),
    ownerId: identifierSchema.optional(),
    type: valueTypeSchema,
    initialValue: z.union([
      z.boolean(),
      z.number().finite(),
      z.string().max(8000),
    ]),
    values: z.array(z.string().min(1).max(128)).min(1).max(100).optional(),
  })
  .superRefine((definition, context) => {
    if ((definition.scope === "global") === (definition.ownerId !== undefined))
      context.addIssue({
        code: "custom",
        path: ["ownerId"],
        message: "variable.invalid_scope",
      });
    if (!valueMatches(definition, definition.initialValue))
      context.addIssue({
        code: "custom",
        path: ["initialValue"],
        message: "variable.invalid_value",
      });
    if (
      definition.type === "enum" &&
      (!definition.values ||
        new Set(definition.values).size !== definition.values.length)
    )
      context.addIssue({
        code: "custom",
        path: ["values"],
        message: "variable.invalid_enum",
      });
    if (definition.type !== "enum" && definition.values)
      context.addIssue({
        code: "custom",
        path: ["values"],
        message: "variable.unexpected_enum",
      });
  });
export type VariableDefinition = DeepReadonly<z.infer<typeof variableSchema>>;
export type VariableValues = Readonly<Record<string, TypedValue>>;

export function valueMatches(
  definition: {
    readonly type: ValueType;
    readonly values?: readonly string[] | undefined;
  },
  value: Primitive,
): boolean {
  if (definition.type === "boolean") return typeof value === "boolean";
  if (definition.type === "integer")
    return typeof value === "number" && Number.isSafeInteger(value);
  if (definition.type === "decimal")
    return typeof value === "number" && Number.isFinite(value);
  if (definition.type === "string")
    return typeof value === "string" && value.length <= 8000;
  return typeof value === "string" && !!definition.values?.includes(value);
}

export function variableKey(reference: VariableReference): string {
  return reference.scope === "global"
    ? `global:${reference.variableId}`
    : `${reference.scope}:${reference.ownerId}:${reference.variableId}`;
}

export function definitionReference(
  definition: VariableDefinition,
): VariableReference {
  if (definition.scope === "global")
    return { scope: "global", variableId: definition.id };
  if (!definition.ownerId) throw new NarrativeFault("variable.invalid_scope");
  return {
    scope: definition.scope,
    ownerId: definition.ownerId,
    variableId: definition.id,
  };
}

export function readVariable(
  values: VariableValues,
  reference: VariableReference,
  sceneId: string,
): TypedValue {
  if (reference.scope === "scene" && reference.ownerId !== sceneId)
    throw new NarrativeFault("variable.inactive_scope");
  const value = values[variableKey(reference)];
  if (!value) throw new NarrativeFault("variable.missing");
  return value;
}

export function initialVariables(
  definitions: readonly VariableDefinition[],
  sceneId: string,
): Record<string, TypedValue> {
  const result: Record<string, TypedValue> = {};
  for (const definition of definitions) {
    if (definition.scope !== "scene" || definition.ownerId === sceneId)
      result[variableKey(definitionReference(definition))] = {
        type: definition.type,
        value: definition.initialValue,
      };
  }
  return result;
}
