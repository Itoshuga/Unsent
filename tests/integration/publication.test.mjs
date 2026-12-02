import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { withHostedProject } from "../helpers/hosted-project.mjs";
import {
  publicationFixture,
  sourceForFixture,
  removePublicationFixtures,
} from "../helpers/publication-fixture.mjs";
test("published releases are immutable and permission checked; progress batches are transactional, idempotent and owner isolated", async () =>
  withHostedProject(async (stack) => {
    const owners = [],
      clients = [];
    for (let i = 0; i < 2; i++) {
      const email = `publication-${randomUUID()}@example.test`,
        password = `Only-test-${randomUUID()}`,
        created = await stack.createUser({
          email,
          password,
          email_confirm: true,
        });
      assert.ifError(created.error);
      owners.push(created.data.user.id);
      const c = stack.client();
      assert.ifError(
        (await c.auth.signInWithPassword({ email, password })).error,
      );
      clients.push(c);
    }
    const [a, b] = clients,
      [author, reader] = owners;
    try {
      const draft = await publicationFixture(a),
        source = sourceForFixture(draft),
        releaseId = randomUUID();
      const args = {
        p_actor: author,
        p_release_id: releaseId,
        p_story_id: draft.storyId,
        p_command_id: randomUUID(),
        p_revision: draft.revision,
        p_hash: "a".repeat(64),
        p_source: source,
        p_continuations: {},
        p_visibility: "private",
      };
      assert.equal(
        (await a.rpc("commit_story_release", args)).error?.code,
        "42501",
      );
      assert.ifError(
        (await stack.admin.rpc("commit_story_release", args)).error,
      );
      assert.equal(
        (await stack.admin.rpc("commit_story_release", args)).data,
        releaseId,
      );
      assert.equal(
        (
          await stack.admin.rpc("commit_story_release", {
            ...args,
            p_hash: "b".repeat(64),
          })
        ).error?.message,
        "command_reused",
      );
      assert.deepEqual(
        (await b.from("story_releases").select("id").eq("id", releaseId)).data,
        [],
      );
      assert.deepEqual(
        (
          await stack
            .client()
            .from("story_releases")
            .select("id")
            .eq("id", releaseId)
        ).data ?? [],
        [],
      );
      assert.equal(
        (
          await stack.admin
            .from("story_releases")
            .update({ content_hash: "b".repeat(64) })
            .eq("id", releaseId)
        ).error?.message,
        "release_immutable",
      );
      assert.equal(
        (
          await stack.admin
            .from("stories")
            .update({ state: "deleting" })
            .eq("id", draft.storyId)
        ).error?.message,
        "story_published",
      );
      assert.ifError(
        (
          await stack.admin
            .from("story_releases")
            .update({ visibility: "unlisted" })
            .eq("id", releaseId)
        ).error,
      );
      assert.equal(
        (await b.from("story_releases").select("id").eq("id", releaseId)).data
          .length,
        1,
      );
      assert.equal(
        (await b.rpc("load_story_draft", { p_story_id: draft.storyId })).data,
        null,
      );
      const runId = randomUUID(),
        batch = {
          p_actor: reader,
          p_run_id: runId,
          p_release_id: releaseId,
          p_parent_id: null,
          p_batch_id: randomUUID(),
          p_expected: -1,
          p_control: {
            state: {
              runId,
              releaseId,
              storyId: draft.storyId,
              mode: "play",
              lastSequence: 0,
              status: "running",
            },
          },
          p_messages: [],
          p_events: [],
        };
      assert.equal(
        (await b.rpc("commit_player_batch", batch)).error?.code,
        "42501",
      );
      assert.equal(
        (await stack.admin.rpc("commit_player_batch", batch)).data,
        0,
      );
      const competing = await Promise.all(
        [1, 2].map((n) =>
          stack.admin.rpc("commit_player_batch", {
            ...batch,
            p_batch_id: randomUUID(),
            p_expected: 0,
            p_control: { ...batch.p_control, tag: n },
          }),
        ),
      );
      assert.equal(competing.filter((r) => !r.error).length, 1);
      assert.equal(competing.find((r) => r.error)?.error.code, "40001");
      assert.equal(
        (await stack.admin.rpc("commit_player_batch", batch)).data,
        0,
      );
      assert.equal(
        (
          await stack.admin.rpc("commit_player_batch", {
            ...batch,
            p_control: { ...batch.p_control, tag: 9 },
          })
        ).error?.message,
        "batch_reused",
      );
      assert.equal(
        (
          await stack.admin.rpc("commit_player_batch", {
            ...batch,
            p_actor: author,
            p_batch_id: randomUUID(),
            p_expected: 1,
          })
        ).error?.code,
        "42501",
      );
      assert.deepEqual(
        (await a.from("player_runs").select("id").eq("id", runId)).data,
        [],
      );
      assert.ifError(
        (
          await stack.admin
            .from("story_releases")
            .update({ visibility: "withdrawn" })
            .eq("id", releaseId)
        ).error,
      );
      assert.equal(
        (await b.from("story_releases").select("id").eq("id", releaseId)).data
          .length,
        1,
      );
      assert.ifError(
        (
          await stack.admin
            .from("story_releases")
            .update({ visibility: "private" })
            .eq("id", releaseId)
        ).error,
      );
      assert.deepEqual(
        (await b.from("story_releases").select("id").eq("id", releaseId)).data,
        [],
      );
    } finally {
      await removePublicationFixtures(stack, owners);
    }
  }));
