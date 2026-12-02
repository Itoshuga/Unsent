import { expect, it } from "vitest";
import { linearStory, TEST_RELEASE_ID } from "@/core/testing/story";
import { start, testContent } from "@/core/testing/runtime";
import type { LocalRun, RunRepository } from "../ports/run-repository";
import { newPhone, unread } from "../model/phone";
import { PlayerSession } from "./session";
import { PlayerClock } from "./clock";
import { sourceFromDraft } from "../model/source";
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
