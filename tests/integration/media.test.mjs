import { randomUUID, createHash } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { localStack } from "../helpers/local-stack.mjs";
import { initialPatch } from "../helpers/draft-fixture.mjs";

test("processed images stay private, deduplicate across copies and clean up resumably without breaking references", async () => {
  const stack = localStack(),
    users = [],
    clients = [],
    storyIds = [],
    paths = [];
  const password = `Media-${randomUUID()}`;
  try {
    for (let i = 0; i < 2; i++) {
      const email = `media-${randomUUID()}@example.test`;
      const created = await stack.admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      assert.ifError(created.error);
      users.push(created.data.user);
      const c = stack.client();
      assert.ifError(
        (await c.auth.signInWithPassword({ email, password })).error,
      );
      clients.push(c);
    }
    const [a, b] = clients,
      actor = users[0].id,
      id = randomUUID();
    storyIds.push(id);
    assert.ifError(
      (
        await a.rpc("save_story_draft", {
          p_story_id: id,
          p_command_id: randomUUID(),
          p_expected_revision: 0,
          p_create: true,
          p_patch: initialPatch("Private images"),
        })
      ).error,
    );
    const image = await sharp({
      create: { width: 64, height: 48, channels: 3, background: "#c3ec98" },
    })
      .webp({ quality: 82 })
      .toBuffer();
    const args = {
      p_actor: actor,
      p_story_id: id,
      p_command_id: randomUUID(),
      p_expected_revision: 1,
      p_object_id: randomUUID(),
      p_sha256: createHash("sha256").update(image).digest("hex"),
      p_width: 64,
      p_height: 48,
      p_bytes: image.length,
      p_thumbnail_bytes: image.length,
      p_label: "Cover",
      p_alt_text: "Green field",
      p_rights_basis: "original",
      p_source: "",
    };
    assert.ok(
      (await a.rpc("begin_story_image", args)).error,
      "normal sessions cannot claim server processing",
    );
    const reservation = await stack.admin.rpc("begin_story_image", args);
    assert.ifError(reservation.error);
    const r = reservation.data;
    assert.equal(r.state, "pending");
    paths.push(r.imagePath, r.thumbnailPath);
    assert.equal(
      (await a.rpc("load_story_draft", { p_story_id: id })).data.assets[0]
        .state,
      "pending",
    );
    assert.deepEqual((await b.from("media_objects").select("*")).data, []);
    assert.ok(
      (
        await stack.admin.rpc("complete_story_image", {
          p_actor: actor,
          p_asset_id: r.assetId,
        })
      ).error,
      "cannot complete before storage",
    );
    assert.ok(
      (
        await a.storage
          .from("story-images")
          .upload(r.imagePath, image, { contentType: "image/webp" })
      ).error,
      "direct user upload forbidden",
    );
    for (const path of paths)
      assert.ifError(
        (
          await stack.admin.storage
            .from("story-images")
            .upload(path, image, { contentType: "image/webp" })
        ).error,
      );
    assert.ok(
      (await a.storage.from("story-images").download(r.imagePath)).error,
      "pending files remain hidden",
    );
    assert.ifError(
      (
        await stack.admin.rpc("complete_story_image", {
          p_actor: actor,
          p_asset_id: r.assetId,
        })
      ).error,
    );
    assert.ifError(
      (
        await stack.admin.rpc("complete_story_image", {
          p_actor: actor,
          p_asset_id: r.assetId,
        })
      ).error,
    );
    let draft = (await a.rpc("load_story_draft", { p_story_id: id })).data;
    assert.equal(draft.revision, 3);
    assert.equal(draft.assets[0].state, "ready");
    assert.ifError(
      (await a.storage.from("story-images").download(r.imagePath)).error,
    );
    assert.ok(
      (await b.storage.from("story-images").download(r.imagePath)).error,
    );
    assert.ok(
      (await stack.client().storage.from("story-images").download(r.imagePath))
        .error,
    );
    const publicUrl = stack
      .client()
      .storage.from("story-images")
      .getPublicUrl(r.imagePath).data.publicUrl;
    assert.ok(
      (await fetch(publicUrl)).status >= 400,
      "public URL cannot expose private objects",
    );
    await a.storage.from("story-images").remove([r.imagePath]);
    assert.ifError(
      (await a.storage.from("story-images").download(r.imagePath)).error,
      "user cannot bypass reference-aware deletion",
    );
    const repeat = await stack.admin.rpc("begin_story_image", args);
    assert.ifError(repeat.error);
    assert.equal(repeat.data.assetId, r.assetId);
    assert.equal(repeat.data.state, "ready");
    const dedup = await stack.admin.rpc("begin_story_image", {
      ...args,
      p_command_id: randomUUID(),
      p_expected_revision: 3,
      p_object_id: randomUUID(),
    });
    assert.ifError(dedup.error);
    assert.equal(dedup.data.assetId, r.assetId);
    assert.equal(dedup.data.revision, 3);
    const cover = { ...draft.metadata, coverAssetId: r.assetId };
    assert.ifError(
      (
        await a.rpc("save_story_draft", {
          p_story_id: id,
          p_command_id: randomUUID(),
          p_expected_revision: 3,
          p_patch: { metadata: cover },
        })
      ).error,
    );
    assert.ok(
      (
        await a.rpc("prepare_story_asset_removal", {
          p_story_id: id,
          p_asset_id: r.assetId,
          p_command_id: randomUUID(),
          p_expected_revision: 4,
        })
      ).error,
      "referenced cover cannot be removed",
    );
    const target = randomUUID();
    storyIds.push(target);
    const clone = {
      p_story_id: id,
      p_new_story_id: target,
      p_command_id: randomUUID(),
      p_expected_revision: 4,
      p_title: "Copy with image",
    };
    assert.ifError((await a.rpc("duplicate_story", clone)).error);
    assert.ifError((await a.rpc("duplicate_story", clone)).error);
    assert.equal(
      (await a.rpc("load_story_draft", { p_story_id: target })).data.assets[0]
        .id,
      r.assetId,
    );
    assert.equal((await a.from("media_objects").select("id")).data.length, 1);
    assert.ifError(
      (
        await a.rpc("save_story_draft", {
          p_story_id: id,
          p_command_id: randomUUID(),
          p_expected_revision: 4,
          p_patch: { metadata: draft.metadata },
        })
      ).error,
    );
    const unlink = {
      p_story_id: id,
      p_asset_id: r.assetId,
      p_command_id: randomUUID(),
      p_expected_revision: 5,
    };
    const unlinked = await a.rpc("prepare_story_asset_removal", unlink);
    assert.ifError(unlinked.error);
    assert.equal(unlinked.data.needsCleanup, false);
    assert.ifError(
      (await a.storage.from("story-images").download(r.imagePath)).error,
      "copy keeps image alive",
    );
    assert.ok(
      (
        await b.rpc("prepare_story_deletion", {
          p_story_id: target,
          p_command_id: randomUUID(),
          p_expected_revision: 1,
        })
      ).error,
    );
    const deletion = {
      p_story_id: target,
      p_command_id: randomUUID(),
      p_expected_revision: 1,
    };
    const prepared = await a.rpc("prepare_story_deletion", deletion);
    assert.ifError(prepared.error);
    assert.ifError((await a.rpc("prepare_story_deletion", deletion)).error);
    assert.equal(
      (await a.rpc("load_story_draft", { p_story_id: target })).data,
      null,
    );
    assert.ok(
      (
        await stack.admin.rpc("complete_story_deletion", {
          p_actor: actor,
          p_story_id: target,
        })
      ).error,
      "cannot discard a pending cleanup",
    );
    assert.ok(
      (
        await stack.admin.rpc("complete_image_removal", {
          p_actor: actor,
          p_asset_id: r.assetId,
        })
      ).error,
      "cannot forget stored files",
    );
    assert.ifError(
      (await stack.admin.storage.from("story-images").remove(paths)).error,
    );
    assert.ifError(
      (
        await stack.admin.rpc("complete_image_removal", {
          p_actor: actor,
          p_asset_id: r.assetId,
        })
      ).error,
    );
    assert.ifError(
      (
        await stack.admin.rpc("complete_image_removal", {
          p_actor: actor,
          p_asset_id: r.assetId,
        })
      ).error,
    );
    assert.ifError(
      (
        await stack.admin.rpc("complete_story_deletion", {
          p_actor: actor,
          p_story_id: target,
        })
      ).error,
    );
    assert.ifError(
      (
        await stack.admin.rpc("complete_story_deletion", {
          p_actor: actor,
          p_story_id: target,
        })
      ).error,
    );
    assert.equal(
      (await a.rpc("duplicate_story", clone)).error,
      null,
      "lost response receipt does not resurrect a deleted copy",
    );
    assert.equal((await a.from("media_objects").select("id")).data.length, 0);
  } finally {
    if (paths.length)
      await stack.admin.storage.from("story-images").remove(paths);
    if (storyIds.length)
      assert.ifError(
        (await stack.admin.from("stories").delete().in("id", storyIds)).error,
      );
    for (const user of users) {
      await stack.admin.from("media_objects").delete().eq("owner_id", user.id);
      await stack.admin
        .from("story_write_receipts")
        .delete()
        .eq("owner_id", user.id);
      assert.ifError((await stack.admin.auth.admin.deleteUser(user.id)).error);
    }
  }
});
