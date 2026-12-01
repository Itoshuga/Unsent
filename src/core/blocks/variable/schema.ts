import { z } from "zod";
import { referenceSchema } from "../../story/variables";
import { operandDataSchema } from "../../story/conditions";
export const assignmentSchema = z.strictObject({
  reference: referenceSchema,
  value: operandDataSchema,
});
export type AssignmentConfig = z.infer<typeof assignmentSchema>;
