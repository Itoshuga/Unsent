import "server-only";
import { checkJson } from "@/core/shared/json";
import { createClient } from "@supabase/supabase-js";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { getPublicSupabaseConfig } from "@/config/public-env";
import { getRequestOrigin } from "@/config/server-env";
import type { Database } from "@/infrastructure/supabase/database.types";
export const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
export async function member() {
  const client = await createServerSupabase();
  if (!client) throw Error("unavailable");
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) throw Error("unauthorized");
  return { client, user };
}
export function serverSupabase() {
  const config = getPublicSupabaseConfig(),
    key = process.env.SUPABASE_SECRET_KEY;
  if (!config || !key?.startsWith("sb_secret_")) throw Error("unavailable");
  return createClient<Database>(config.url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(20000) }),
    },
  });
}
export async function readBody(request: Request, limit = 8 * 1024 * 1024) {
  if (
    request.headers.get("origin") !==
      (await getRequestOrigin(request.headers, request.url)) ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    throw Error("forbidden");
  const reader = request.body?.getReader();
  if (!reader) throw Error("invalid");
  let size = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw Error("too_large");
    }
    chunks.push(value);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!checkJson(value).ok) throw Error("invalid");
    return value;
  } catch {
    throw Error("invalid");
  }
}
export function failure(error: unknown) {
  const code = error instanceof Error ? error.message : "unavailable";
  const statuses: Record<string, number> = {
    unauthorized: 401,
    forbidden: 403,
    not_found: 404,
    invalid: 400,
    too_large: 413,
    conflict: 409,
    batch_reused: 409,
    breaking_update: 409,
    continuation_missing: 409,
  };
  return reply(
    { error: code in statuses ? code : "unavailable" },
    statuses[code] ?? 503,
  );
}
