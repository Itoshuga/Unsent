import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPublicSupabaseConfig } from "@/config/public-env";
import { getRequestOrigin } from "@/config/server-env";
import type { Database } from "./database.types";

export async function createServerSupabase() {
  const config = getPublicSupabaseConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  const origin = await getRequestOrigin();
  return createServerClient<Database>(config.url, config.key, {
    cookieOptions: {
      httpOnly: true,
      secure: new URL(origin).protocol === "https:",
      sameSite: "lax",
      path: "/",
    },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        // Server Components cannot write cookies; the proxy refreshes them first.
        // Actions and route handlers are allowed to persist the same cookies.
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch (error) {
          if (
            !(error instanceof Error) ||
            !error.message.includes("Cookies can only be modified")
          )
            throw error;
        }
      },
    },
  });
}
