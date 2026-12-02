import "server-only";
import { releaseSchema, type Release } from "../model/release";
import { publicationAdmin } from "./access";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/infrastructure/supabase/database.types";
export const json = (v: unknown): Json => JSON.parse(JSON.stringify(v)) as Json;
export function databaseFailure(error: { code?: string; message?: string }) {
  if (error.code === "40001") throw Error("conflict");
  if (error.message === "batch_reused" || error.message === "command_reused")
    throw Error("batch_reused");
  if (error.code === "42501") throw Error("forbidden");
  throw Error("unavailable");
}
export async function loadRelease(
  client: SupabaseClient<Database>,
  id: string,
): Promise<Release> {
  const { data, error } = await client
    .from("story_releases")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) databaseFailure(error);
  if (!data) throw Error("not_found");
  const release = releaseSchema.parse(data);
  if (release.visibility === "blocked") throw Error("forbidden");
  return release;
}
export async function releaseMessages(runId: string, sequence: number) {
  const rows = [];
  const admin = publicationAdmin();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin
      .from("player_messages")
      .select("conversation_id,message")
      .eq("run_id", runId)
      .lte("sequence", sequence)
      .order("sequence")
      .range(offset, offset + 999);
    if (error) databaseFailure(error);
    rows.push(
      ...(data ?? []).map((r) => ({
        conversationId: r.conversation_id,
        message: r.message,
      })),
    );
    if ((data?.length ?? 0) < 1000) break;
    if (rows.length > 100000) throw Error("too_large");
  }
  return rows;
}
