import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { parseData } from "@/core/shared/json";
import { validateDraft } from "@/domains/stories/model/validation";
import { StoryFault } from "@/domains/stories/model/faults";
import type {
  StoryRepository,
  StoryCursor,
  WriteReceipt,
} from "@/domains/stories/ports/story-repository";
import type { Database, Json } from "./database.types";

const receiptSchema = z.strictObject({
  storyId: z.uuid(),
  revision: z.number().int().nonnegative(),
  intentHash: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional(),
});
const summariesSchema = z.array(
  z.strictObject({
    id: z.uuid(),
    title: z.string(),
    language: z.string(),
    revision: z.number().int().nonnegative(),
    state: z.enum(["active", "deleting"]),
    updated_at: z.iso.datetime({ offset: true }),
    cover_asset_id: z.string().nullable(),
    chapter_count: z.number().int().nonnegative(),
  }),
);
export const cursorSchema = z.strictObject({
  updatedAt: z.iso.datetime({ offset: true }),
  id: z.uuid(),
});

export function storyDatabaseError(error: {
  code?: string;
  message?: string;
}): StoryFault {
  if (error.code === "40001") return new StoryFault("conflict");
  if (error.code === "42501") return new StoryFault("not_found");
  if (error.message === "command_reused")
    return new StoryFault("command_reused");
  if (error.code === "23503") return new StoryFault("referenced");
  if (error.message?.includes("limit") || error.message?.includes("quota"))
    return new StoryFault("limit");
  if (error.message?.startsWith("media_"))
    return new StoryFault("media_pending");
  if (error.code?.startsWith("23") || error.code?.startsWith("22"))
    return new StoryFault("invalid");
  return new StoryFault("unavailable");
}
function receipt(input: unknown): WriteReceipt {
  const parsed = parseData(receiptSchema, input);
  if (!parsed.ok) throw new StoryFault("unavailable");
  return parsed.value;
}
const json = (input: unknown): Json =>
  JSON.parse(JSON.stringify(input)) as Json;

export function createStoryRepository(
  client: SupabaseClient<Database>,
): StoryRepository {
  return {
    async list(cursor?: StoryCursor) {
      const { data, error } = await client.rpc("list_owned_stories", {
        p_limit: 51,
        ...(cursor
          ? { p_before: cursor.updatedAt, p_before_id: cursor.id }
          : {}),
      });
      if (error) throw storyDatabaseError(error);
      const parsed = parseData(summariesSchema, data);
      if (!parsed.ok) throw new StoryFault("unavailable");
      const rows = parsed.value.slice(0, 50);
      const last = rows.at(-1);
      return {
        stories: rows.map((row) => ({
          id: row.id,
          title: row.title,
          language: row.language,
          revision: row.revision,
          state: row.state,
          updatedAt: row.updated_at,
          coverAssetId: row.cover_asset_id,
          chapterCount: row.chapter_count,
        })),
        next:
          parsed.value.length > 50 && last
            ? { updatedAt: last.updated_at, id: last.id }
            : null,
      };
    },
    async load(storyId) {
      const { data, error } = await client.rpc("load_story_draft", {
        p_story_id: storyId,
      });
      if (error) throw storyDatabaseError(error);
      if (data === null) return null;
      const parsed = validateDraft(data);
      if (!parsed.ok) throw new StoryFault("invalid");
      return parsed.value;
    },
    async receipt(commandId, storyId, intentHash) {
      const { data, error } = await client
        .from("story_write_receipts")
        .select("result")
        .eq("command_id", commandId)
        .maybeSingle();
      if (error) throw storyDatabaseError(error);
      if (!data) return null;
      const committed = receipt(data.result);
      if (committed.storyId !== storyId || committed.intentHash !== intentHash)
        throw new StoryFault("command_reused");
      return committed;
    },
    async save(input) {
      const { data, error } = await client.rpc("save_story_draft", {
        p_story_id: input.storyId,
        p_command_id: input.commandId,
        p_expected_revision: input.expectedRevision,
        p_patch: json({ ...input.patch, intentHash: input.intentHash }),
        p_create: input.create ?? false,
      });
      if (error) throw storyDatabaseError(error);
      return receipt(data);
    },
    async duplicate(input) {
      const { data, error } = await client.rpc("duplicate_story", {
        p_story_id: input.storyId,
        p_new_story_id: input.targetId,
        p_command_id: input.commandId,
        p_expected_revision: input.expectedRevision,
        p_title: input.title,
      });
      if (error) throw storyDatabaseError(error);
      return receipt(data);
    },
  };
}
