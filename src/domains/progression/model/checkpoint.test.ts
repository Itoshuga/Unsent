import { it, expect } from "vitest";
import {
  initialize,
  decide,
  prepareContent,
  builtinRegistry,
  restoreState,
} from "@/core";
import {
  linearStory,
  TEST_RELEASE_ID,
  TEST_RUN_ID,
} from "@/core/testing/story";
import { playerSourceSchema } from "@/domains/player/model/source";
import { newPhone } from "@/domains/player/model/phone";
import type { LocalRun } from "@/domains/player/ports/run-repository";
import type { Release } from "@/domains/publication/model/release";
import {
  forkRun,
  controlOf,
  controlSchema,
  messagesAfter,
  restoreCheckpoint,
} from "./checkpoint";
const newId = "00000000-0000-4000-8000-000000000099";
function fixture(wait = false) {
  const story = linearStory();
  if (wait) {
    const scene = story.chapters[0]!.scenes[0]!;
    scene.graph.blocks = [
      {
        id: "waiting",
        type: "chapter.wait",
        version: 1,
        config: { continuationId: "next" },
      },
    ];
    scene.graph.edges = [];
    scene.graph.entryBlockId = "waiting";
    story.entryPoint.blockId = "waiting";
  }
  const source = playerSourceSchema.parse({
      story,
      characters: story.characters,
      assets: [],
    }),
    prepared = prepareContent(story, TEST_RELEASE_ID, builtinRegistry);
  if (!prepared.ok) throw Error("fixture");
  const clock = { wallTimeMs: 1000, activeTimeMs: 0 },
    initial = initialize(prepared.value, {
      runId: TEST_RUN_ID,
      mode: "play",
      seed: 123,
      clock,
    });
  if (!initial.ok) throw Error("fixture");
  const decision = decide(
    initial.value,
    {
      type: "advance",
      runId: TEST_RUN_ID,
      commandId: "first",
      expectedRevision: 0,
      clock,
      maxSteps: 100,
    },
    prepared.value,
  );
  if (decision.kind !== "accepted") throw Error("fixture");
  const run: LocalRun = {
    key: `owner:${story.storyId}:published:${TEST_RUN_ID}`,
    ownerId: "00000000-0000-4000-8000-000000000088",
    published: true,
    releaseId: TEST_RELEASE_ID,
    source,
    state: decision.state,
    observedClock: clock,
    phone: newPhone(),
    version: 1,
    updatedAt: 1000,
  };
  const release: Release = {
    id: TEST_RELEASE_ID,
    story_id: story.storyId,
    owner_id: run.ownerId,
    source,
    number: 1,
    draft_revision: 1,
    content_hash: "a".repeat(64),
    continuations: {},
    visibility: "unlisted",
    created_at: "2026-12-02T00:00:00Z",
  };
  return { run, release };
}
it("reconstructs a valid checkpoint from append-only messages and rejects duplicates", () => {
  const { run, release } = fixture(),
    control = controlOf(run),
    messages = messagesAfter(run, 0);
  expect("conversations" in control.state).toBe(false);
  expect(messagesAfter(run, run.state.lastSequence)).toEqual([]);
  expect(
    restoreCheckpoint(control, messages, release, run.ownerId, 2).state,
  ).toEqual(run.state);
  expect(() =>
    restoreCheckpoint(
      control,
      [...messages, ...messages],
      release,
      run.ownerId,
      2,
    ),
  ).toThrow("incompatible");
});
it("keeps historical batch receipts replayable and restores their conversation defaults", () => {
  const { run, release } = fixture();
  const previous = controlOf(run);
  delete previous.state.activeConversationId;
  delete previous.state.openedConversationIds;
  const wire = controlSchema.parse(previous);
  expect(wire).toEqual(previous);
  const resumed = restoreCheckpoint(
    wire,
    messagesAfter(run, 0),
    release,
    run.ownerId,
    1,
  );
  expect(resumed.state.activeConversationId).toBeNull();
  expect(resumed.state.openedConversationIds).toEqual([]);
});

it("forks identities, pending waits and receipts without changing narrative text or random state", () => {
  const { run } = fixture(),
    copy = forkRun(run, newId),
    prepared = prepareContent(
      copy.source.story,
      copy.releaseId,
      builtinRegistry,
    );
  if (!prepared.ok) throw Error("fixture");
  expect(restoreState(copy.state, prepared.value).ok).toBe(true);
  expect(copy.state.runId).toBe(newId);
  expect(copy.state.randomState).toBe(run.state.randomState);
  expect(copy.parentRunId).toBe(run.state.runId);
  expect(run.state.runId).toBe(TEST_RUN_ID);
  expect(
    Object.values(copy.state.conversations)
      .flat()
      .map((m) => m.text),
  ).toEqual(
    Object.values(run.state.conversations)
      .flat()
      .map((m) => m.text),
  );
});
it("explicitly continues an additive chapter release in a new game and preserves the old checkpoint", () => {
  const { run, release } = fixture(true),
    next = structuredClone(release);
  next.id = newId;
  next.number = 2;
  next.source.story.draftRevision = 2;
  next.source.story.chapters.push({
    id: "next-chapter",
    title: "Next",
    order: 1,
    scenes: [
      {
        id: "next-scene",
        title: "Next",
        graph: {
          sceneId: "next-scene",
          entryBlockId: "end",
          blocks: [
            {
              id: "end",
              type: "story.end",
              version: 1,
              config: { endingId: "end" },
            },
          ],
          edges: [],
        },
      },
    ],
  });
  next.continuations.next = {
    chapterId: "next-chapter",
    sceneId: "next-scene",
    blockId: "end",
  };
  expect(run.state.status).toBe("awaiting-content");
  const copy = forkRun(run, "00000000-0000-4000-8000-000000000077", next);
  expect(copy.state.status).toBe("running");
  expect(copy.state.cursor.sceneId).toBe("next-scene");
  expect(copy.releaseId).toBe(next.id);
  expect(run.state.status).toBe("awaiting-content");
  next.source.story.chapters[0]!.title = "Changed";
  expect(() => forkRun(run, newId, next)).toThrow("breaking_update");
});
