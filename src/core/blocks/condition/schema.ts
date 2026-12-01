import { z } from "zod";
import { expressionSchema } from "../../story/conditions";
export const conditionSchema = z.strictObject({ expression: expressionSchema });
