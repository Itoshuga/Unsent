import { z } from "zod";

export const authModes = [
  "sign-in",
  "sign-up",
  "forgot-password",
  "reset-password",
] as const;
export type AuthMode = (typeof authModes)[number];
export function isAuthMode(value: unknown): value is AuthMode {
  return authModes.some((mode) => mode === value);
}
export const emailSchema = z
  .email({ error: "invalid_email" })
  .max(254, { error: "invalid_email" });
export const passwordSchema = z
  .string()
  .min(12, { error: "invalid_password" })
  .max(128, { error: "invalid_password" });
export const displayNameSchema = z
  .string()
  .trim()
  .min(1, { error: "invalid_name" })
  .max(60, { error: "invalid_name" });
export const signInSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, { error: "invalid_password" })
    .max(128, { error: "invalid_password" }),
});
export const signUpSchema = signInSchema.extend({
  password: passwordSchema,
  displayName: displayNameSchema,
});

export type AuthError =
  | "invalid_email"
  | "invalid_password"
  | "invalid_name"
  | "invalid_credentials"
  | "email_not_confirmed"
  | "rate_limited"
  | "unavailable"
  | "invalid_session"
  | "save_failed";
export type FormState = {
  status: "idle" | "error" | "success";
  error?: AuthError;
  field?: string;
  message?: "checkEmail" | "resetSent" | "saved";
  email?: string;
  displayName?: string;
};
export const initialFormState: FormState = { status: "idle" };

export function authErrorCode(error: {
  code?: string | undefined;
  status?: number | undefined;
}): AuthError {
  if (
    error.status === 429 ||
    error.code === "over_request_rate_limit" ||
    error.code === "over_email_send_rate_limit"
  )
    return "rate_limited";
  if (error.code === "email_not_confirmed") return "email_not_confirmed";
  if (error.code === "invalid_credentials") return "invalid_credentials";
  return "unavailable";
}

export function authDestination(
  locale: "fr" | "en",
  type: "signup" | "recovery",
): string {
  return `/${locale}/${type === "recovery" ? "reset-password" : "account"}`;
}
