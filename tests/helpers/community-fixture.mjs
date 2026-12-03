import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import {
  publicationFixture,
  sourceForFixture,
} from "./publication-fixture.mjs";
export async function enrollFixture(stack, id) {
  const result = await stack.admin.auth.admin.getUserById(id);
  assert.ifError(result.error);
  assert.ok(result.data.user.app_metadata.unsent_test_run);
  assert.ifError(
    (await stack.admin.from("community_members").insert({ user_id: id })).error,
  );
}
export async function communityRelease(stack, client, owner, options = {}) {
  const draft = await publicationFixture(
    client,
    options.title ?? `Minuit ${randomUUID().slice(0, 8)}`,
  );

  const id = randomUUID();
  const result = await stack.admin.rpc("commit_story_release", {
    p_actor: owner,
    p_release_id: id,
    p_story_id: draft.storyId,
    p_command_id: randomUUID(),
    p_revision: draft.revision,
    p_hash: "c".repeat(64),
    p_source: sourceForFixture(draft),
    p_continuations: {},
    p_visibility: "unlisted",
  });
  assert.ifError(result.error);
  return { draft, releaseId: id };
}
