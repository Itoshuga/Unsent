import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/infrastructure/supabase/database.types";
import { createMediaAdmin } from "@/infrastructure/supabase/media-admin";
import { storyDatabaseError } from "@/infrastructure/supabase/story-repository";
import { StoryFault } from "@/domains/stories/model/faults";
import { processStoryImage } from "../processing/images";

export const imageDetailsSchema = z.strictObject({
  label: z.string().trim().min(1).max(200),
  altText: z.string().trim().min(1).max(500),
  rightsBasis: z.enum(["original", "licensed", "public-domain"]),
  source: z.string().max(2000),
});
const reservationSchema = z.object({
  assetId: z.uuid(),
  state: z.enum(["ready", "pending"]),
  imagePath: z.string(),
  thumbnailPath: z.string(),
});

export async function uploadStoryImage(
  actor: string,
  storyId: string,
  commandId: string,
  revision: number,
  details: z.infer<typeof imageDetailsSchema>,
  file: File,
) {
  const image = await processStoryImage(
    new Uint8Array(await file.arrayBuffer()),
    file.type,
  );
  const admin = createMediaAdmin();
  const reserved = await admin.rpc("begin_story_image", {
    p_actor: actor,
    p_story_id: storyId,
    p_command_id: commandId,
    p_expected_revision: revision,
    p_object_id: randomUUID(),
    p_sha256: image.sha256,
    p_width: image.width,
    p_height: image.height,
    p_bytes: image.bytes,
    p_thumbnail_bytes: image.thumbnailBytes,
    p_label: details.label,
    p_alt_text: details.altText,
    p_rights_basis: details.rightsBasis,
    p_source: details.source,
  });
  if (reserved.error) throw storyDatabaseError(reserved.error);
  const result = reservationSchema.parse(reserved.data);
  if (result.state === "ready") return result.assetId;
  try {
    for (const [path, bytes] of [
      [result.imagePath, image.image],
      [result.thumbnailPath, image.thumbnail],
    ] as const) {
      const uploaded = await admin.storage
        .from("story-images")
        .upload(path, bytes, {
          contentType: "image/webp",
          upsert: false,
          cacheControl: "0",
        });
      // Only this bounded server adapter can write immutable paths. A completed
      // earlier upload may be replayed after its response was lost.
      if (uploaded.error && uploaded.error.statusCode !== "409")
        throw new StoryFault("media_pending");
    }
    const completed = await admin.rpc("complete_story_image", {
      p_actor: actor,
      p_asset_id: result.assetId,
    });
    if (completed.error) throw storyDatabaseError(completed.error);
    return result.assetId;
  } catch (error) {
    // Deletion can win while storage requests are in flight. Once those requests
    // return, remove their known immutable paths if the reservation was retired.
    const current = await admin
      .from("media_objects")
      .select("state")
      .eq("id", result.assetId)
      .eq("owner_id", actor)
      .maybeSingle();
    if (
      !current.error &&
      (!current.data || current.data.state === "deleting")
    ) {
      await admin.storage
        .from("story-images")
        .remove([result.imagePath, result.thumbnailPath]);
    }
    throw error;
  }
}

async function cleanImage(
  admin: SupabaseClient<Database>,
  actor: string,
  assetId: string,
) {
  const object = await admin
    .from("media_objects")
    .select("storage_path,thumbnail_path")
    .eq("id", assetId)
    .eq("owner_id", actor)
    .eq("state", "deleting")
    .maybeSingle();
  if (object.error) throw new StoryFault("media_pending");
  if (!object.data) return;
  if (!object.data.storage_path || !object.data.thumbnail_path)
    throw new StoryFault("media_pending");
  const removed = await admin.storage
    .from("story-images")
    .remove([object.data.storage_path, object.data.thumbnail_path]);
  if (removed.error) throw new StoryFault("media_pending");
  const completed = await admin.rpc("complete_image_removal", {
    p_actor: actor,
    p_asset_id: assetId,
  });
  if (completed.error) throw storyDatabaseError(completed.error);
}
export async function deleteStoryImage(
  client: SupabaseClient<Database>,
  actor: string,
  storyId: string,
  assetId: string,
  commandId: string,
  revision: number,
) {
  const result = await client.rpc("prepare_story_asset_removal", {
    p_story_id: storyId,
    p_asset_id: assetId,
    p_command_id: commandId,
    p_expected_revision: revision,
  });
  if (result.error) throw storyDatabaseError(result.error);
  const removal = z.object({ needsCleanup: z.boolean() }).parse(result.data);
  if (removal.needsCleanup)
    await cleanImage(createMediaAdmin(), actor, assetId);
}
export async function deleteStory(
  client: SupabaseClient<Database>,
  actor: string,
  storyId: string,
  commandId: string,
  revision: number,
) {
  const result = await client.rpc("prepare_story_deletion", {
    p_story_id: storyId,
    p_command_id: commandId,
    p_expected_revision: revision,
  });
  if (result.error) throw storyDatabaseError(result.error);
  try {
    const admin = createMediaAdmin();
    const links = await admin
      .from("story_assets")
      .select("asset_id")
      .eq("story_id", storyId)
      .eq("state", "deleting");
    if (links.error) throw new StoryFault("media_pending");
    for (const link of links.data)
      await cleanImage(admin, actor, link.asset_id);
    const completed = await admin.rpc("complete_story_deletion", {
      p_actor: actor,
      p_story_id: storyId,
    });
    if (completed.error) throw storyDatabaseError(completed.error);
  } catch {
    throw new StoryFault("media_pending");
  }
}
