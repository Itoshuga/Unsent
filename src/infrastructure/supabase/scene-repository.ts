import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { freezeData, parseData } from "@/core/shared/json";
import { studioSceneSchema } from "@/domains/studio/model/schema";
import type {
  SceneRepository,
  SceneReceipt,
} from "@/domains/studio/ports/scene-repository";
import { StoryFault } from "@/domains/stories/model/faults";
import { storyDatabaseError } from "./story-repository";
import type { Database, Json } from "./database.types";
const receiptSchema = z.strictObject({
  storyId: z.uuid(),
  sceneId: z.string(),
  revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  intentHash: z.string().regex(/^[0-9a-f]{64}$/),
});
function receipt(input: unknown): SceneReceipt {
  const parsed = parseData(receiptSchema, input);
  if (!parsed.ok) throw new StoryFault("unavailable");
  return parsed.value;
}
const json = (value: unknown): Json =>
  JSON.parse(JSON.stringify(value)) as Json;
export function createSceneRepository(
  client: SupabaseClient<Database>,
): SceneRepository {
  return {
    async load(storyId, sceneId) {
      const { data, error } = await client.rpc("load_studio_scene", {
        p_story_id: storyId,
        p_scene_id: sceneId,
      });
      if (error) throw storyDatabaseError(error);
      if (data === null) return null;
      const parsed = parseData(studioSceneSchema, data);
      if (!parsed.ok) throw new StoryFault("invalid");
      return freezeData(parsed.value);
    },
    async receipt(commandId, storyId, sceneId, hash) {
      const { data, error } = await client
        .from("story_write_receipts")
        .select("result")
        .eq("command_id", commandId)
        .maybeSingle();
      if (error) throw storyDatabaseError(error);
      if (!data) return null;
      const checked = parseData(receiptSchema, data.result);
      if (!checked.ok) throw new StoryFault("command_reused");
      const parsed = checked.value;
      if (
        parsed.storyId !== storyId ||
        parsed.sceneId !== sceneId ||
        parsed.intentHash !== hash
      )
        throw new StoryFault("command_reused");
      return parsed;
    },
    async save(storyId, sceneId, input, hash) {
      const { data, error } = await client.rpc("save_studio_scene", {
        p_story_id: storyId,
        p_scene_id: sceneId,
        p_command_id: input.commandId,
        p_expected_revision: input.expectedRevision,
        p_graph: json(input.graph),
        p_layout: json(input.layout),
        p_intent_hash: hash,
      });
      if (error) throw storyDatabaseError(error);
      return receipt(data);
    },
  };
}
