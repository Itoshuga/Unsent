import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { withHostedProject } from "../helpers/hosted-project.mjs";
import {
  enrollFixture,
  communityRelease,
} from "../helpers/community-fixture.mjs";
import { removePublicationFixtures } from "../helpers/publication-fixture.mjs";
test("closed community persists discovery, shelves and ratings without exposing private data or granting direct writes", async () =>
  withHostedProject(async (stack) => {
    const owners = [],
      clients = [];
    for (let i = 0; i < 3; i++) {
      const email = `community-${randomUUID()}@example.test`,
        password = `Community-${randomUUID()}`,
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
    const [author, reader, outsider] = owners,
      [a, b, c] = clients;
    const read = async (actor, request) =>
      stack.admin.rpc("read_community", { p_actor: actor, p_request: request });
    const write = async (actor, body) =>
      stack.admin.rpc("write_community", {
        p_actor: actor,
        p_request: { commandId: randomUUID(), ...body },
      });
    try {
      await enrollFixture(stack, author);
      await enrollFixture(stack, reader);
      assert.equal(
        (await read(outsider, { kind: "browse" })).error?.message,
        "community_closed",
      );
      const { draft, releaseId } = await communityRelease(stack, a, author),
        sid = draft.storyId;
      const handle = `writer_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
      const profile = {
        kind: "profile",
        revision: 0,
        handle,
        displayName: "Noa, auteur",
        biography: "Une fiction originale de recette.",
        enabled: true,
      };
      assert.equal(
        (
          await a.rpc("write_community", {
            p_actor: author,
            p_request: { ...profile, commandId: randomUUID() },
          })
        ).error?.code,
        "42501",
      );
      assert.ifError((await write(author, profile)).error);
      const listing = {
        kind: "listing",
        revision: 0,
        storyId: sid,
        releaseId,
        completion: "ongoing",
        durationMinutes: 12,
        enabled: true,
        commandId: randomUUID(),
      };
      assert.ifError((await write(author, listing)).error);
      assert.equal((await write(author, listing)).data.revision, 1);
      assert.equal(
        (await write(author, { ...listing, durationMinutes: 99 })).error
          ?.message,
        "command_reused",
      );
      const catalog = await read(reader, { kind: "browse", q: "connexion" });
      assert.ifError(catalog.error);
      assert.ok(catalog.data.items.some((x) => x.storyId === sid));
      assert.ok(
        catalog.data.items.every(
          (x) => !("email" in x) && !("source" in x) && !("control" in x),
        ),
      );
      assert.equal(
        (await read(reader, { kind: "browse", language: "xx" })).data.items
          .length,
        0,
      );
      assert.equal(
        (await read(reader, { kind: "creator", handle })).data.profile
          .displayName,
        profile.displayName,
      );
      assert.equal(
        (await b.from("community_profiles").select("*").eq("user_id", author))
          .data.length,
        0,
      );
      assert.equal(
        (await c.from("community_catalog").select("*")).error?.code,
        "42501",
      );
      assert.equal(
        (
          await stack.client().rpc("read_community", {
            p_actor: reader,
            p_request: { kind: "browse" },
          })
        ).error?.code,
        "42501",
      );
      assert.equal(
        (await write(reader, { ...listing, commandId: randomUUID() })).error
          ?.code,
        "42501",
      );
      assert.ifError(
        (
          await write(reader, {
            kind: "shelf",
            storyId: sid,
            field: "favorite",
            value: true,
          })
        ).error,
      );
      assert.ifError(
        (
          await write(reader, {
            kind: "shelf",
            storyId: sid,
            field: "readLater",
            value: true,
          })
        ).error,
      );
      let library = await read(reader, {
        kind: "library",
        filter: "favorites",
      });
      assert.ifError(library.error);
      assert.equal(
        library.data.items.find((x) => x.storyId === sid).readLater,
        true,
      );
      assert.equal(
        (await write(reader, { kind: "rating", storyId: sid, value: 4 })).error
          ?.message,
        "rating_requires_play",
      );
      // Database policy fixture; the browser suite uses the real Player and engine checkpoint.
      const run = randomUUID();
      assert.ifError(
        (
          await stack.admin.rpc("commit_player_batch", {
            p_actor: reader,
            p_run_id: run,
            p_release_id: releaseId,
            p_parent_id: null,
            p_batch_id: randomUUID(),
            p_expected: -1,
            p_control: {
              state: {
                runId: run,
                releaseId,
                storyId: sid,
                mode: "play",
                lastSequence: 1,
                status: "running",
              },
            },
            p_messages: [],
            p_events: [],
          })
        ).error,
      );
      assert.ifError(
        (await write(reader, { kind: "rating", storyId: sid, value: 4 })).error,
      );
      assert.ifError(
        (await write(reader, { kind: "rating", storyId: sid, value: 5 })).error,
      );
      const detail = await read(reader, { kind: "detail", storyId: sid });
      assert.ifError(detail.error);
      assert.equal(detail.data.card.rating, 5);
      assert.equal(detail.data.card.ratingCount, 1);
      assert.equal(detail.data.card.favoriteCount, 1);
      assert.equal(detail.data.card.playerCount, 1);
      assert.equal(detail.data.resume.runId, run);
      assert.equal(
        (await write(author, { kind: "rating", storyId: sid, value: 5 })).error
          ?.message,
        "rating_requires_play",
      );
      assert.equal(
        (
          await write(author, {
            ...listing,
            revision: 0,
            commandId: randomUUID(),
          })
        ).error?.code,
        "40001",
      );
      assert.ifError(
        (await write(author, { ...profile, revision: 1, enabled: false }))
          .error,
      );
      assert.equal(
        (await read(reader, { kind: "detail", storyId: sid })).data,
        null,
      );
      assert.equal(
        (await read(reader, { kind: "creator", handle })).data,
        null,
      );
      assert.ifError(
        (
          await write(reader, {
            kind: "shelf",
            storyId: sid,
            field: "favorite",
            value: false,
          })
        ).error,
      );
      assert.ifError(
        (await write(reader, { kind: "rating", storyId: sid, value: null }))
          .error,
      );
      assert.ifError((await write(author, { ...profile, revision: 2 })).error);
      assert.ifError(
        (
          await stack.admin
            .from("story_releases")
            .update({ visibility: "private" })
            .eq("id", releaseId)
        ).error,
      );
      assert.equal(
        (await read(reader, { kind: "detail", storyId: sid })).data,
        null,
      );
      library = await read(reader, { kind: "library" });
      assert.equal(
        library.data.items.find((x) => x.storyId === sid).metadata,
        null,
      );
      assert.ifError(
        (
          await stack.admin
            .from("community_members")
            .delete()
            .eq("user_id", reader)
        ).error,
      );
      assert.equal(
        (await read(reader, { kind: "browse" })).error?.message,
        "community_closed",
      );
    } finally {
      await removePublicationFixtures(stack, owners);
    }
  }));
