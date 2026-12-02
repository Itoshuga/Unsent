import { expect, it } from "vitest";
import { linearStory, TEST_RELEASE_ID } from "@/core/testing/story";
import { start, testContent } from "@/core/testing/runtime";
import type { LocalRun, RunRepository } from "../ports/run-repository";
import { newPhone, unread, otherUnreadThread } from "../model/phone";
import { PlayerSession } from "./session";
import { PlayerClock } from "./clock";
import {
  controlOf,
  messagesAfter,
  restoreCheckpoint,
} from "@/domains/progression/model/checkpoint";
import { playerSourceSchema, sourceFromDraft } from "../model/source";
import { draftSchema } from "@/domains/stories/model/schema";
export function runFixture(mode: "play" | "simulation" = "play"): LocalRun {
  const story = linearStory();
  return {
    key: `owner:${story.storyId}:${mode}`,
    ownerId: "owner",
    version: 0,
    releaseId: TEST_RELEASE_ID,
    source: {
      story,
      characters: story.characters.map((c) => ({
        ...c,
        biography: "",
        fictionalPhone: "",
        color: "#386b34",
      })),
      assets: [],
    },
    state: start(testContent(story), { mode }),
    phone: newPhone(),
    updatedAt: 1000,
    observedClock: { wallTimeMs: 1000, activeTimeMs: 0 },
  };
}
const time = { wallTimeMs: 1001, activeTimeMs: 1 };
it("does not reveal a proposed message before the durable commit, preserves it on failure and retries unchanged", async () => {
  let reject: ((e: Error) => void) | undefined;
  const writes: LocalRun[] = [];
  const repository: RunRepository = {
    load: async () => null,
    remove: async () => {},
    commit: async (_v, next) => {
      writes.push(next);
      if (writes.length === 1)
        return new Promise((_resolve, r) => {
          reject = r;
        });
    },
  };
  const session = new PlayerSession(runFixture(), repository, () => "cmd-1"),
    pending = session.command({ type: "advance", maxSteps: 100 }, time);
  expect(session.getSnapshot().busy).toBe(true);
  expect(session.getSnapshot().run.state.conversations["lea-chat"]).toEqual([]);
  reject!(Error("quota"));
  await pending;
  expect(session.getSnapshot().error).toBe("storage");
  expect(session.getSnapshot().run.state.revision).toBe(0);
  expect(await session.command({ type: "advance", maxSteps: 100 }, time)).toBe(
    false,
  );
  await session.retry();
  expect(writes[1]).toEqual(writes[0]);
  expect(
    session.getSnapshot().run.state.conversations["lea-chat"],
  ).toHaveLength(1);
});
it("stops a stale tab on CAS conflict and isolates read state from narrative execution", async () => {
  let head = 0;
  const repository: RunRepository = {
    load: async () => null,
    remove: async () => {},
    commit: async (expected) => {
      if (expected !== head) throw Error("conflict");
      head++;
    },
  };
  const initial = runFixture(),
    a = new PlayerSession(initial, repository, () => "cmd-1"),
    b = new PlayerSession(initial, repository, () => "cmd-1");
  await a.command({ type: "advance", maxSteps: 100 }, time);
  expect(
    unread(
      a.getSnapshot().run.state,
      a.getSnapshot().run.phone,
      "lea-chat",
      "player",
    ),
  ).toHaveLength(1);
  const revision = a.getSnapshot().run.state.revision;
  await a.openConversation("lea-chat");
  expect(a.getSnapshot().run.state.revision).toBe(revision);
  expect(
    unread(
      a.getSnapshot().run.state,
      a.getSnapshot().run.phone,
      "lea-chat",
      "player",
    ),
  ).toEqual([]);
  await b.command({ type: "advance", maxSteps: 100 }, time);
  expect(b.getSnapshot().error).toBe("conflict");
  expect(await b.retry()).toBe(false);
});
it("preserves active time across suspension, keeps elapsed time, and accelerates only simulations", () => {
  let mono = 0,
    wall = 1000;
  const clock = new PlayerClock(
    { wallTimeMs: wall, activeTimeMs: 0 },
    "play",
    () => mono,
    () => wall,
  );
  clock.configure(true, 100);
  mono = 100;
  wall = 1100;
  expect(clock.read()).toEqual({ wallTimeMs: 1100, activeTimeMs: 100 });
  clock.configure(false, 1);
  mono = 1100;
  wall = 2100;
  expect(clock.read()).toEqual({ wallTimeMs: 2100, activeTimeMs: 100 });
  const saved = clock.read(),
    resumed = new PlayerClock(
      saved,
      "simulation",
      () => mono,
      () => wall,
    );
  resumed.configure(true, 10);
  mono += 100;
  expect(resumed.read()).toEqual({ wallTimeMs: 3100, activeTimeMs: 1100 });
});
it("builds a real scoped snapshot despite unrelated empty scenes, without inventing terminal blocks", () => {
  const story = linearStory(),
    draft = draftSchema.parse({
      draftVersion: 1,
      storyId: story.storyId,
      revision: story.draftRevision,
      metadata: story.metadata,
      settings: story.settings,
      characters: story.characters,
      conversations: story.conversations,
      variables: [],
      assets: [],
      entrySceneId: "empty",
      chapters: [
        {
          id: story.chapters[0]!.id,
          title: story.chapters[0]!.title,
          scenes: [
            ...story.chapters[0]!.scenes,
            {
              id: "empty",
              title: "Unwritten",
              graph: {
                sceneId: "empty",
                entryBlockId: null,
                blocks: [],
                edges: [],
              },
            },
          ],
        },
      ],
    });
  expect(sourceFromDraft(draft).ok).toBe(false);
  const result = sourceFromDraft(draft, {
    chapterId: "chapter-1",
    sceneId: "station",
    blockId: "arrival",
  });
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.value.story.chapters[0]?.scenes).toHaveLength(1);
    expect(result.value.story.chapters[0]?.scenes[0]?.graph.blocks).toEqual(
      story.chapters[0]?.scenes[0]?.graph.blocks,
    );
  }
});

it("unlocks each authored thread at its start and keeps other open threads and unread messages after checkpoint restore", async () => {
  const story = linearStory();
  story.characters.push({ id: "zoe", displayName: "Zoé" });
  story.conversations.push({
    id: "group",
    kind: "group",
    title: "Sur le quai",
    participantIds: ["lea", "zoe", "player"],
  });
  const graph = story.chapters[0]!.scenes[0]!.graph;
  graph.blocks = [
    {
      id: "arrival",
      type: "conversation.start",
      version: 1,
      config: { conversationId: "lea-chat" },
    },
    {
      id: "first",
      type: "message.text",
      version: 1,
      config: { senderId: "lea", text: "Salut !" },
    },
    {
      id: "meeting",
      type: "conversation.start",
      version: 1,
      config: { conversationId: "group" },
    },
    {
      id: "second",
      type: "message.text",
      version: 1,
      config: { senderId: "zoe", text: "Bienvenue !" },
    },
    graph.blocks.at(-1)!,
  ];
  graph.edges = graph.blocks.slice(1).map((b, i) => ({
    id: "link-" + i,
    fromBlockId: graph.blocks[i]!.id,
    fromPortId: "next",
    toBlockId: b.id,
  }));
  const base = runFixture(),
    source = playerSourceSchema.parse({
      story,
      characters: story.characters,
      assets: [],
    });
  const repository: RunRepository = {
    load: async () => null,
    remove: async () => {},
    commit: async () => {},
  };
  let serial = 0;
  const session = new PlayerSession(
    { ...base, source, state: start(testContent(story)) },
    repository,
    () => "cmd-" + ++serial,
  );
  expect(session.visibleConversations).toEqual([]);
  expect(await session.openConversation("group")).toBe(false);
  const advance = () => session.command({ type: "advance", maxSteps: 1 }, time);
  await advance();
  expect(session.visibleConversations.map((c) => c.id)).toEqual(["lea-chat"]);
  await advance();
  expect(await session.openConversation("lea-chat")).toBe(true);
  await advance();
  expect(session.visibleConversations.map((c) => c.id)).toEqual([
    "lea-chat",
    "group",
  ]);
  const open = session.getSnapshot().run;
  expect(open.state.conversations.group).toHaveLength(0);
  expect(open.phone.conversationId).toBe("lea-chat");
  const restored = restoreCheckpoint(
    controlOf(open),
    messagesAfter(open, 0),
    {
      id: open.releaseId,
      story_id: story.storyId,
      source,
      owner_id: open.ownerId,
      number: 1,
      draft_revision: 1,
      content_hash: "a".repeat(64),
      continuations: {},
      visibility: "private",
      created_at: "2026-01-01T00:00:00Z",
    },
    open.ownerId,
    open.version,
  );
  const resumed = new PlayerSession(
    restored,
    repository,
    () => "cmd-" + ++serial,
  );
  expect(resumed.visibleConversations.map((c) => c.id)).toEqual([
    "lea-chat",
    "group",
  ]);
  await resumed.command({ type: "advance", maxSteps: 1 }, time);
  const after = resumed.getSnapshot().run;
  expect(
    unread(after.state, after.phone, "group", "player").map((m) => m.text),
  ).toEqual(["Bienvenue !"]);
  expect(unread(after.state, after.phone, "lea-chat", "player")).toEqual([]);
  expect(otherUnreadThread(after.state, after.phone, "player")).toBe("group");
  await resumed.openConversation("group");
  expect(
    otherUnreadThread(after.state, resumed.getSnapshot().run.phone, "player"),
  ).toBeNull();
  expect(after.phone.conversationId).toBe("lea-chat");
});

it("starts a block simulation with its authored conversation and without previous messages", () => {
  const story = linearStory(),
    scene = story.chapters[0]!.scenes[0]!;
  scene.graph.blocks[0] = {
    id: "arrival",
    type: "conversation.start",
    version: 1,
    config: { conversationId: "lea-chat" },
  };
  scene.graph.blocks[2]!.config = { senderId: "lea", text: "Dernier message" };
  const draft = draftSchema.parse({
    draftVersion: 1,
    storyId: story.storyId,
    revision: 1,
    metadata: story.metadata,
    settings: story.settings,
    characters: story.characters,
    conversations: story.conversations,
    variables: [],
    assets: [],
    entrySceneId: scene.id,
    chapters: story.chapters.map(({ id, title, scenes }) => ({
      id,
      title,
      scenes,
    })),
  });
  const selected = { ...story.entryPoint, blockId: "last-message" };
  const built = sourceFromDraft(draft, selected);
  if (!built.ok) throw Error(JSON.stringify(built.diagnostics));
  expect(built.value.story.entryPoint).toEqual(story.entryPoint);
  expect(built.value.simulationStart).toEqual(selected);
  const initial = start(testContent(built.value.story), {
    mode: "simulation",
    startAt: selected,
  });
  expect(initial.cursor).toEqual(selected);
  expect(initial.activeConversationId).toBe("lea-chat");
  expect(initial.openedConversationIds).toContain("lea-chat");
  expect(initial.conversations["lea-chat"]).toEqual([]);
});
