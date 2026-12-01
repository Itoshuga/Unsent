import { z } from "zod";
import {
  diagnostic,
  NarrativeFault,
  type Diagnostic,
} from "../shared/diagnostics";
import {
  referenceSchema,
  readVariable,
  variableKey,
  definitionReference,
  valueMatches,
  type TypedValue,
  type ValueType,
  type VariableDefinition,
  type VariableReference,
  type VariableValues,
} from "./variables";

export type Operand =
  | z.infer<typeof literalSchema>
  | ({ readonly kind: "variable" } & VariableReference);
export type Expression =
  | {
      readonly op: "eq" | "ne" | "gt" | "gte" | "lt" | "lte";
      readonly left: Operand;
      readonly right: Operand;
    }
  | { readonly op: "all"; readonly terms: readonly Expression[] }
  | { readonly op: "any"; readonly terms: readonly Expression[] }
  | { readonly op: "not"; readonly term: Expression };

export const literalSchema = z.discriminatedUnion("valueType", [
  z.strictObject({
    kind: z.literal("literal"),
    valueType: z.literal("boolean"),
    value: z.boolean(),
  }),
  z.strictObject({
    kind: z.literal("literal"),
    valueType: z.literal("integer"),
    value: z
      .number()
      .int()
      .min(Number.MIN_SAFE_INTEGER)
      .max(Number.MAX_SAFE_INTEGER),
  }),
  z.strictObject({
    kind: z.literal("literal"),
    valueType: z.literal("decimal"),
    value: z.number().finite(),
  }),
  z.strictObject({
    kind: z.literal("literal"),
    valueType: z.enum(["string", "enum"]),
    value: z.string().max(8000),
  }),
]);
// A variable operand is strict about the whole object, including its scope fields.
export const operandDataSchema = z.union([
  literalSchema,
  z.discriminatedUnion("scope", [
    z.strictObject({
      kind: z.literal("variable"),
      scope: z.literal("global"),
      variableId: referenceSchema.options[0].shape.variableId,
    }),
    z.strictObject({
      kind: z.literal("variable"),
      scope: z.literal("character"),
      ownerId: referenceSchema.options[1].shape.ownerId,
      variableId: referenceSchema.options[1].shape.variableId,
    }),
    z.strictObject({
      kind: z.literal("variable"),
      scope: z.literal("scene"),
      ownerId: referenceSchema.options[2].shape.ownerId,
      variableId: referenceSchema.options[2].shape.variableId,
    }),
  ]),
]);

export const expressionSchema: z.ZodType<Expression> = z
  .lazy(() =>
    z.union([
      z.strictObject({
        op: z.enum(["eq", "ne", "gt", "gte", "lt", "lte"]),
        left: operandDataSchema,
        right: operandDataSchema,
      }),
      z.strictObject({
        op: z.enum(["all", "any"]),
        terms: z.array(expressionSchema).min(1).max(100),
      }),
      z.strictObject({ op: z.literal("not"), term: expressionSchema }),
    ]),
  )
  .superRefine((expression, context) => {
    const pending: { expression: Expression; depth: number }[] = [
      { expression, depth: 1 },
    ];
    let count = 0;
    while (pending.length) {
      const item = pending.pop();
      if (!item) break;
      if (++count > 100 || item.depth > 16) {
        context.addIssue({ code: "custom", message: "condition.too_complex" });
        return;
      }
      if (item.expression.op === "not")
        pending.push({
          expression: item.expression.term,
          depth: item.depth + 1,
        });
      else if (item.expression.op === "all" || item.expression.op === "any")
        pending.push(
          ...item.expression.terms.map((term) => ({
            expression: term,
            depth: item.depth + 1,
          })),
        );
    }
  });

export function validateExpression(
  expression: Expression,
  definitions: readonly VariableDefinition[],
  sceneId: string,
): Diagnostic[] {
  const index = new Map(
    definitions.map((definition) => [
      variableKey(definitionReference(definition)),
      definition,
    ]),
  );
  const diagnostics: Diagnostic[] = [];
  function descriptor(
    operand: Operand,
  ): { type: ValueType; definition?: VariableDefinition } | null {
    if (operand.kind === "literal") return { type: operand.valueType };
    if (operand.scope === "scene" && operand.ownerId !== sceneId) {
      diagnostics.push(diagnostic("variable.inactive_scope"));
      return null;
    }
    const definition = index.get(variableKey(operand));
    if (!definition) {
      diagnostics.push(diagnostic("variable.missing"));
      return null;
    }
    return { type: definition.type, definition };
  }
  function visit(term: Expression) {
    if (term.op === "not") {
      visit(term.term);
      return;
    }
    if (term.op === "all" || term.op === "any") {
      term.terms.forEach(visit);
      return;
    }
    const left = descriptor(term.left),
      right = descriptor(term.right);
    if (!left || !right) return;
    const numeric = [left.type, right.type].every(
      (type) => type === "integer" || type === "decimal",
    );
    if (
      term.op === "eq" || term.op === "ne" ? left.type !== right.type : !numeric
    )
      diagnostics.push(diagnostic("condition.incompatible_types"));
    if (
      left.definition?.type === "enum" &&
      term.right.kind === "literal" &&
      !valueMatches(left.definition, term.right.value)
    )
      diagnostics.push(diagnostic("condition.invalid_enum_value"));
    if (
      right.definition?.type === "enum" &&
      term.left.kind === "literal" &&
      !valueMatches(right.definition, term.left.value)
    )
      diagnostics.push(diagnostic("condition.invalid_enum_value"));
  }
  visit(expression);
  return diagnostics;
}

export function evaluateExpression(
  expression: Expression,
  variables: VariableValues,
  sceneId: string,
): boolean {
  if (expression.op === "all")
    return expression.terms.every((term) =>
      evaluateExpression(term, variables, sceneId),
    );
  if (expression.op === "any")
    return expression.terms.some((term) =>
      evaluateExpression(term, variables, sceneId),
    );
  if (expression.op === "not")
    return !evaluateExpression(expression.term, variables, sceneId);
  function value(operand: Operand): TypedValue {
    return operand.kind === "literal"
      ? { type: operand.valueType, value: operand.value }
      : readVariable(variables, operand, sceneId);
  }
  const left = value(expression.left),
    right = value(expression.right);
  if (expression.op === "eq" || expression.op === "ne") {
    if (left.type !== right.type)
      throw new NarrativeFault("condition.incompatible_types");
    return expression.op === "eq"
      ? left.value === right.value
      : left.value !== right.value;
  }
  if (typeof left.value !== "number" || typeof right.value !== "number")
    throw new NarrativeFault("condition.incompatible_types");
  if (expression.op === "gt") return left.value > right.value;
  if (expression.op === "gte") return left.value >= right.value;
  if (expression.op === "lt") return left.value < right.value;
  return left.value <= right.value;
}
