import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { canonicalJson } from "@/core/shared/json";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import {
  publicationSource,
  continuationsSchema,
  releaseSchema,
} from "../model/release";
import { member, publicationAdmin } from "./access";
import { databaseFailure, json } from "./repository";
export const publishSchema = z.strictObject({
  commandId: z.uuid(),
  revision: z.number().int().nonnegative(),
  chapters: z.array(z.string().min(1).max(128)).min(1).max(1000),
  continuations: continuationsSchema,
  visibility: z.enum(["private", "unlisted"]),
  validateOnly: z.boolean(),
});
export async function publish(storyId: string, input: unknown) {
  const body = publishSchema.parse(input),
    { client, user } = await member();
  const admin = publicationAdmin();
  const prior = await admin
    .from("story_releases")
    .select("*")
    .eq("owner_id", user.id)
    .eq("command_id", body.commandId)
    .maybeSingle();
  if (prior.error) databaseFailure(prior.error);
  if (prior.data) {
    const r = releaseSchema.parse(prior.data);
    if (
      r.story_id !== storyId ||
      r.draft_revision !== body.revision ||
      canonicalJson(r.source.story.chapters.map((c) => c.id)) !==
        canonicalJson(body.chapters) ||
      canonicalJson(r.continuations) !== canonicalJson(body.continuations)
    )
      throw Error("batch_reused");
    const replay = await admin.rpc("commit_story_release", {
      p_actor: user.id,
      p_release_id: r.id,
      p_story_id: storyId,
      p_command_id: body.commandId,
      p_revision: body.revision,
      p_hash: r.content_hash,
      p_source: json(r.source),
      p_continuations: json(body.continuations),
      p_visibility: body.visibility,
    });
    if (replay.error) databaseFailure(replay.error);
    return { releaseId: r.id, diagnostics: [] };
  }
  const draft = await createStoryRepository(client).load(storyId);
  if (!draft) throw Error("not_found");
  if (draft.revision !== body.revision) throw Error("conflict");
  const checked = publicationSource(draft, body.chapters);
  if (!checked.source)
    return { source: null, diagnostics: checked.diagnostics };
  const scenes = checked.source.story.chapters.flatMap((c) =>
    c.scenes.map((s) => ({ c, s })),
  );
  for (const target of Object.values(body.continuations))
    if (
      !scenes.some(
        ({ c, s }) =>
          c.id === target.chapterId &&
          s.id === target.sceneId &&
          s.graph.blocks.some((b) => b.id === target.blockId),
      )
    )
      throw Error("invalid");
  if (body.validateOnly)
    return { valid: true, diagnostics: checked.diagnostics };
  const id = crypto.randomUUID(),
    hash = createHash("sha256")
      .update(
        canonicalJson({
          source: checked.source,
          continuations: body.continuations,
        }),
      )
      .digest("hex");
  const { data, error } = await admin.rpc("commit_story_release", {
    p_actor: user.id,
    p_release_id: id,
    p_story_id: storyId,
    p_command_id: body.commandId,
    p_revision: body.revision,
    p_hash: hash,
    p_source: json(checked.source),
    p_continuations: json(body.continuations),
    p_visibility: body.visibility,
  });
  if (error) databaseFailure(error);
  return { releaseId: data, diagnostics: checked.diagnostics };
}
