import { formStateSchema, type AuthMode, type FormState } from "./model/auth";
import type { Locale } from "@/i18n/locales";

/** Auth uses a bounded JSON endpoint, independent of the React action protocol. */
export async function requestAuthentication(
  mode: AuthMode,
  locale: Locale,
  form: FormData,
): Promise<FormState> {
  const email =
    typeof form.get("email") === "string"
      ? String(form.get("email")).slice(0, 254)
      : "";
  const displayName =
    typeof form.get("displayName") === "string"
      ? String(form.get("displayName")).slice(0, 60)
      : "";
  const unavailable: FormState = {
    status: "error",
    error: "unavailable",
    email,
    displayName,
  };
  try {
    const response = await fetch(`/${locale}/auth/${mode}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        Object.fromEntries(
          ["email", "password", "displayName"].flatMap((key) =>
            typeof form.get(key) === "string" ? [[key, form.get(key)]] : [],
          ),
        ),
      ),
    });
    if (!response.headers.get("content-type")?.includes("application/json"))
      return unavailable;
    const parsed = formStateSchema.safeParse(await response.json());
    if (!parsed.success || (!response.ok && parsed.data.status !== "error"))
      return unavailable;
    if (
      parsed.data.status === "idle" ||
      (parsed.data.status === "error" && !parsed.data.error) ||
      (parsed.data.status === "success" &&
        (mode === "sign-in" || mode === "reset-password") &&
        !parsed.data.destination) ||
      (parsed.data.status === "success" &&
        (mode === "sign-up" || mode === "forgot-password") &&
        !parsed.data.message)
    )
      return unavailable;
    return {
      ...parsed.data,
      email: parsed.data.email ?? email,
      displayName: parsed.data.displayName ?? displayName,
    };
  } catch {
    return unavailable;
  }
}
