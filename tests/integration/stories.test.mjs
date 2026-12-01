import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { localStack } from "../helpers/local-stack.mjs";

function initialPatch(title = "Private draft") {
  return {
    metadata: {
      title,
      synopsis: "",
      description: "",
      language: "fr",
      genres: [],
      tags: [],
      ageRating: "unrated",
      contentWarnings: [],
    },
    settings: {
      playerCharacterId: "player",
      enabledApps: ["messages"],
      themeId: "default",
      defaultPacing: "standard",
    },
    entrySceneId: "scene",
    chapters: {
      remove: [],
      upsert: [{ id: "chapter", title: "Chapitre", position: 0 }],
    },
    scenes: {
      remove: [],
      upsert: [
        {
          id: "scene",
          chapterId: "chapter",
          title: "Scène",
          position: 0,
          graph: {
            sceneId: "scene",
            entryBlockId: null,
            blocks: [],
            edges: [],
          },
        },
      ],
    },
    characters: {
      remove: [],
      upsert: [
        {
          id: "player",
          displayName: "Vous",
          biography: "",
          fictionalPhone: "",
          color: "#386b34",
        },
      ],
    },
    conversations: { remove: [], upsert: [] },
    variables: { remove: [], upsert: [] },
  };
}

test("owner drafts are private, transactional, revision checked and idempotent through the real API", async () => {
  const stack = localStack();
  const users = [],
    clients = [],
    storyIds = [];
  const password = `Test-${randomUUID()}-only`;
  try {
    for (let index = 0; index < 2; index++) {
      const email = `draft-${randomUUID()}@example.test`;
      const account = await stack.admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      assert.ifError(account.error);
      users.push(account.data.user);
      const client = stack.client();
      assert.ifError(
        (await client.auth.signInWithPassword({ email, password })).error,
      );
      clients.push(client);
    }
    const [a, b] = clients;
    const id = randomUUID();
    storyIds.push(id);
    const create = {
      p_story_id: id,
      p_command_id: randomUUID(),
      p_expected_revision: 0,
      p_patch: initialPatch(),
      p_create: true,
    };
    const created = await a.rpc("save_story_draft", create);
    assert.ifError(created.error);
    assert.deepEqual(created.data, { storyId: id, revision: 1 });
    assert.deepEqual(
      (await a.rpc("save_story_draft", create)).data,
      created.data,
    );
    assert.equal(
      (
        await a.rpc("save_story_draft", {
          ...create,
          p_patch: initialPatch("Changed retry"),
        })
      ).error?.message,
      "command_reused",
    );
    const loaded = await a.rpc("load_story_draft", { p_story_id: id });
    assert.ifError(loaded.error);
    assert.equal(loaded.data.metadata.title, "Private draft");
    assert.equal(loaded.data.chapters[0].scenes[0].graph.blocks.length, 0);
    assert.equal(
      (await b.rpc("load_story_draft", { p_story_id: id })).data,
      null,
    );
    assert.deepEqual((await b.rpc("list_owned_stories")).data, []);
    assert.equal(
      (await stack.client().rpc("load_story_draft", { p_story_id: id })).error
        ?.code,
      "42501",
    );
    for (const table of [
      "stories",
      "story_drafts",
      "draft_chapters",
      "draft_scenes",
      "draft_characters",
      "draft_conversations",
      "draft_conversation_members",
      "draft_variables",
      "story_write_receipts",
    ]) {
      assert.deepEqual((await b.from(table).select("*")).data, []);
      assert.equal((await a.from(table).insert({})).error?.code, "42501");
      assert.equal(
        (
          await a
            .from(table)
            .delete()
            .eq(table === "stories" ? "id" : "story_id", id)
        ).error?.code,
        "42501",
      );
    }
    assert.equal(
      (
        await b.rpc("save_story_draft", {
          p_story_id: id,
          p_command_id: randomUUID(),
          p_expected_revision: 1,
          p_patch: { metadata: initialPatch("Intrusion").metadata },
        })
      ).error?.code,
      "42501",
    );
    const first = {
      p_story_id: id,
      p_command_id: randomUUID(),
      p_expected_revision: 1,
      p_patch: {
        intentHash: "a".repeat(64),
        metadata: initialPatch("First writer").metadata,
      },
    };
    const second = {
      ...first,
      p_command_id: randomUUID(),
      p_patch: {
        intentHash: "b".repeat(64),
        metadata: initialPatch("Second writer").metadata,
      },
    };
    const results = await Promise.all([
      a.rpc("save_story_draft", first),
      a.rpc("save_story_draft", second),
    ]);
    assert.equal(results.filter(({ error }) => !error).length, 1);
    assert.equal(results.find(({ error }) => error)?.error.code, "40001");
    const winner = results[0].error ? second : first;
    assert.equal((await a.rpc("save_story_draft", winner)).data.revision, 2);
    assert.equal(
      (
        await a
          .from("story_write_receipts")
          .select("result")
          .eq("command_id", winner.p_command_id)
          .single()
      ).data.result.intentHash,
      winner.p_patch.intentHash,
    );
    const snapshot = (await a.rpc("load_story_draft", { p_story_id: id })).data;
    assert.equal(snapshot.revision, 2);
    const invalid = await a.rpc("save_story_draft", {
      p_story_id: id,
      p_command_id: randomUUID(),
      p_expected_revision: 2,
      p_patch: {
        metadata: initialPatch("Must roll back").metadata,
        conversations: {
          remove: [],
          upsert: [
            {
              id: "invalid",
              title: "Invalid",
              kind: "private",
              participantIds: ["player", "missing"],
            },
          ],
        },
      },
    });
    assert.ok(invalid.error);
    assert.deepEqual(
      (await a.rpc("load_story_draft", { p_story_id: id })).data,
      snapshot,
    );
    assert.ok(
      (
        await a.rpc("save_story_draft", {
          p_story_id: id,
          p_command_id: randomUUID(),
          p_expected_revision: 2,
          p_patch: { characters: { remove: ["player"], upsert: [] } },
        })
      ).error,
    );
    assert.equal(
      (await a.rpc("load_story_draft", { p_story_id: id })).data.revision,
      2,
    );
    const clonedId = randomUUID();
    storyIds.push(clonedId);
    const clone = {
      p_story_id: id,
      p_new_story_id: clonedId,
      p_command_id: randomUUID(),
      p_expected_revision: 2,
      p_title: "Independent copy",
    };
    const duplicated = await a.rpc("duplicate_story", clone);
    assert.ifError(duplicated.error);
    assert.deepEqual(
      (await a.rpc("duplicate_story", clone)).data,
      duplicated.data,
    );
    const copy = (await a.rpc("load_story_draft", { p_story_id: clonedId }))
      .data;
    assert.equal(copy.metadata.title, "Independent copy");
    assert.deepEqual(copy.chapters, snapshot.chapters);
    assert.equal(copy.storyId, clonedId);
    assert.equal((await a.rpc("list_owned_stories")).data.length, 2);
    assert.equal(
      (
        await b.rpc("duplicate_story", {
          ...clone,
          p_new_story_id: randomUUID(),
          p_command_id: randomUUID(),
        })
      ).error?.code,
      "42501",
    );
  } finally {
    for (const client of clients)
      await client.auth.signOut({ scope: "global" });
    if (storyIds.length)
      assert.ifError(
        (await stack.admin.from("stories").delete().in("id", storyIds)).error,
      );
    for (const user of users)
      if (user)
        assert.ifError(
          (await stack.admin.auth.admin.deleteUser(user.id)).error,
        );
  }
});
