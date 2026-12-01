import { z } from "zod";

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, { error: "invalid_name" })
  .max(60, { error: "invalid_name" });
export type ProfileFormState = {
  status: "idle" | "success" | "error";
  error?: "invalid_name" | "unavailable" | "invalid_session" | "save_failed";
  displayName?: string;
};
export const initialProfileState: ProfileFormState = { status: "idle" };
