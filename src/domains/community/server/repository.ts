import "server-only";
import { z } from "zod";
import { member, serverSupabase } from "@/infrastructure/http/member-api";
import type { Json } from "@/infrastructure/supabase/database.types";
export async function communityMember() {
  const access = await member();
  const { data, error } = await access.client
    .from("community_members")
    .select("user_id")
    .eq("user_id", access.user.id)
    .maybeSingle();
  if (error) throw Error("unavailable");
  if (!data) throw Error("community_closed");
  return access;
}
export function communityFailure(error: unknown) {
  if (error instanceof z.ZodError) return { code: "invalid", status: 400 };
  const message = error instanceof Error ? error.message : "unavailable";
  const codes: Record<string, number> = {
    unauthorized: 401,
    community_closed: 403,
    forbidden: 403,
    not_found: 404,
    invalid: 400,
    too_large: 413,
    community_conflict: 409,
    command_reused: 409,
    handle_taken: 409,
    listing_not_ready: 422,
    rating_requires_play: 422,
    rate_limited: 429,
  };
  return {
    code: message in codes ? message : "unavailable",
    status: codes[message] ?? 503,
  };
}
export async function communityRpc(
  actor: string,
  operation: "read_community" | "write_community",
  input: unknown,
) {
  const { data, error } = await serverSupabase().rpc(operation, {
    p_actor: actor,
    p_request: JSON.parse(JSON.stringify(input)) as Json,
  });
  if (error) {
    if (error.code === "23505") throw Error("handle_taken");
    if (error.code === "40001") throw Error("community_conflict");
    if (
      [
        "community_closed",
        "command_reused",
        "listing_not_ready",
        "rating_requires_play",
        "rate_limited",
      ].includes(error.message)
    )
      throw Error(error.message);
    if (error.code === "42501") throw Error("forbidden");
    if (error.code === "23514") throw Error("invalid");
    throw Error("unavailable");
  }
  return data;
}
