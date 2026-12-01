import { z } from "zod";
import type { BlockAddress } from "../shared/diagnostics";

export const identifierSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/)
  .refine((value) => !["constructor", "prototype"].includes(value));
export const addressSchema = z.strictObject({
  chapterId: identifierSchema,
  sceneId: identifierSchema,
  blockId: identifierSchema,
});
export function addressKey(address: BlockAddress): string {
  return `${address.chapterId}/${address.sceneId}/${address.blockId}`;
}
