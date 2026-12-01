import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
export async function assertStudioEditing(a, b, storyId) {
  let revision = (await a.rpc("load_story_draft", { p_story_id: storyId })).data
    .revision;
  const other = {
    id: "other",
    chapterId: "chapter",
    title: "Other scene",
    position: 1,
    graph: {
      sceneId: "other",
      entryBlockId: "private",
      blocks: [
        {
          id: "private",
          type: "story.end",
          version: 1,
          config: { endingId: "never-send-other-config" },
        },
      ],
      edges: [],
    },
  };
  const setup = await a.rpc("save_story_draft", {
    p_story_id: storyId,
    p_command_id: randomUUID(),
    p_expected_revision: revision,
    p_patch: { scenes: { remove: [], upsert: [other] } },
  });
  assert.ifError(setup.error);
  revision = setup.data.revision;
  const graph = {
    sceneId: "scene",
    entryBlockId: "a",
    blocks: [
      {
        id: "a",
        type: "delay",
        version: 1,
        config: { durationMs: 0, mode: "active" },
      },
      { id: "b", type: "story.end", version: 1, config: { endingId: "final" } },
    ],
    edges: [
      { id: "edge", fromBlockId: "a", fromPortId: "next", toBlockId: "b" },
    ],
  };
  const layout = {
    version: 1,
    nodes: [
      { id: "a", x: 40, y: 20 },
      { id: "b", x: 400, y: 20 },
    ],
    viewport: null,
  };
  const request = {
    p_story_id: storyId,
    p_scene_id: "scene",
    p_command_id: randomUUID(),
    p_expected_revision: revision,
    p_graph: graph,
    p_layout: layout,
    p_intent_hash: "d".repeat(64),
  };
  const saved = await a.rpc("save_studio_scene", request);
  assert.ifError(saved.error);
  assert.equal(saved.data.revision, ++revision);
  const loaded = await a.rpc("load_studio_scene", {
    p_story_id: storyId,
    p_scene_id: "scene",
  });
  assert.ifError(loaded.error);
  assert.deepEqual(loaded.data.scene.graph, graph);
  assert.deepEqual(loaded.data.layout, layout);
  assert.ok(!JSON.stringify(loaded.data).includes("never-send-other-config"));
  assert.deepEqual(loaded.data.context.chapters[0].scenes[1].blockIds, [
    "private",
  ]);
  assert.equal(
    (
      await b.rpc("load_studio_scene", {
        p_story_id: storyId,
        p_scene_id: "scene",
      })
    ).data,
    null,
  );
  assert.deepEqual(
    (await b.from("draft_scene_layouts").select("*").eq("story_id", storyId))
      .data,
    [],
  );
  assert.equal(
    (
      await a
        .from("draft_scene_layouts")
        .insert({ story_id: storyId, scene_id: "scene", layout })
    ).error?.code,
    "42501",
  );
  assert.equal(
    (
      await b.rpc("save_studio_scene", {
        ...request,
        p_command_id: randomUUID(),
      })
    ).error?.code,
    "42501",
  );
  const moved = {
    ...layout,
    nodes: [
      { id: "a", x: 88, y: 99 },
      { id: "b", x: 400, y: 20 },
    ],
  };
  const placement = await a.rpc("save_studio_scene", {
    ...request,
    p_command_id: randomUUID(),
    p_expected_revision: revision,
    p_graph: null,
    p_layout: moved,
  });
  assert.ifError(placement.error);
  revision++;
  assert.deepEqual(
    (await a.rpc("save_studio_scene", request)).data,
    saved.data,
  );
  assert.deepEqual(
    (
      await a.rpc("load_studio_scene", {
        p_story_id: storyId,
        p_scene_id: "scene",
      })
    ).data.layout,
    moved,
  );
  assert.equal(
    (await a.rpc("save_studio_scene", { ...request, p_layout: moved })).error
      ?.message,
    "command_reused",
  );
  const race = await Promise.all([
    a.rpc("save_studio_scene", {
      ...request,
      p_command_id: randomUUID(),
      p_expected_revision: revision,
      p_graph: null,
    }),
    a.rpc("save_story_draft", {
      p_story_id: storyId,
      p_command_id: randomUUID(),
      p_expected_revision: revision,
      p_patch: {
        settings: {
          playerCharacterId: "player",
          enabledApps: ["messages"],
          themeId: "default",
          defaultPacing: "slow",
        },
      },
    }),
  ]);
  assert.equal(race.filter((r) => !r.error).length, 1);
  assert.equal(race.find((r) => r.error)?.error.code, "40001");
  revision++;
  const before = (
    await a.rpc("load_studio_scene", {
      p_story_id: storyId,
      p_scene_id: "scene",
    })
  ).data;
  assert.ok(
    (
      await a.rpc("save_studio_scene", {
        ...request,
        p_command_id: randomUUID(),
        p_expected_revision: revision,
        p_layout: { ...layout, nodes: [{ id: "missing", x: 0, y: 0 }] },
      })
    ).error,
  );
  assert.deepEqual(
    (
      await a.rpc("load_studio_scene", {
        p_story_id: storyId,
        p_scene_id: "scene",
      })
    ).data,
    before,
  );
  other.graph.blocks = [
    {
      id: "private",
      type: "scene.transition",
      version: 1,
      config: {
        target: { chapterId: "chapter", sceneId: "scene", blockId: "a" },
      },
    },
  ];
  const incoming = await a.rpc("save_story_draft", {
    p_story_id: storyId,
    p_command_id: randomUUID(),
    p_expected_revision: revision,
    p_patch: { scenes: { remove: [], upsert: [other] } },
  });
  assert.ifError(incoming.error);
  revision++;
  assert.deepEqual(
    (
      await a.rpc("load_studio_scene", {
        p_story_id: storyId,
        p_scene_id: "scene",
      })
    ).data.incomingBlockIds,
    ["a"],
  );
  assert.equal(
    (
      await a.rpc("save_studio_scene", {
        ...request,
        p_command_id: randomUUID(),
        p_expected_revision: revision,
        p_graph: {
          ...graph,
          entryBlockId: "b",
          blocks: [graph.blocks[1]],
          edges: [],
        },
        p_layout: { ...layout, nodes: [layout.nodes[1]] },
      })
    ).error?.code,
    "23503",
  );
  const target = randomUUID(),
    clone = {
      p_story_id: storyId,
      p_new_story_id: target,
      p_command_id: randomUUID(),
      p_expected_revision: revision,
      p_title: "Studio copy",
    };
  const copied = await a.rpc("duplicate_story", clone);
  assert.ifError(copied.error);
  assert.deepEqual((await a.rpc("duplicate_story", clone)).data, copied.data);
  const sourceLayout = (
    await a.rpc("load_studio_scene", {
      p_story_id: storyId,
      p_scene_id: "scene",
    })
  ).data.layout;
  assert.deepEqual(
    (
      await a.rpc("load_studio_scene", {
        p_story_id: target,
        p_scene_id: "scene",
      })
    ).data.layout,
    sourceLayout,
  );
}
