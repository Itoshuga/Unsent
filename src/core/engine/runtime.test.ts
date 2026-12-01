import { describe, expect, it } from "vitest";
import { linearStory } from "../testing/story";
import { command, start, step, testContent, unwrap } from "../testing/runtime";
import { decide, initialize } from "./runtime";
import { restoreState } from "./restore";
import type { NarrativeState } from "./schema";

describe("narrative execution", () => {
  it("plays a linear story without imposing choices and preserves total message order", () => {
    const content = testContent();
    const initial = start(content);
    const arrival = step(content, initial);
    const waiting = step(content, arrival.state);
    expect(initial.conversations["lea-chat"]).toEqual([]);
    expect(
      arrival.state.conversations["lea-chat"]?.map(({ text }) => text),
    ).toEqual(["Tu es encore là ?"]);
    expect(waiting.state.wait?.dueAt).toBe(2202);
    const wake = step(content, waiting.state, {
      type: "wake",
      waitId: waiting.state.wait!.id,
      clock: { wallTimeMs: 2202, activeTimeMs: 2 },
    });
    const second = step(content, wake.state);
    const ending = step(content, second.state);
    expect(ending.state.status).toBe("completed");
    expect(ending.state.endings).toEqual(["first-signal"]);
    const messages = ending.state.conversations["lea-chat"]!;
    expect(messages).toHaveLength(2);
    expect(messages[0]!.sequence).toBeLessThan(messages[1]!.sequence);
    expect(
      new Set(
        [
          ...arrival.events,
          ...waiting.events,
          ...wake.events,
          ...second.events,
          ...ending.events,
        ].map(({ id }) => id),
      ).size,
    ).toBe(ending.state.lastSequence);
    expect(decide(ending.state, command(ending.state), content).kind).toBe(
      "rejected",
    );
    expect(Object.isFrozen(ending.state.conversations["lea-chat"])).toBe(true);
  });
  it("rejects stale revisions, wrong runs, malformed commands and reused IDs without mutation", () => {
    const content = testContent();
    const initial = start(content);
    const input = command(initial);
    const accepted = step(content, initial);
    expect(decide(accepted.state, input, content).kind).toBe("duplicate");
    expect(
      decide(accepted.state, { ...input, maxSteps: 1 }, content).kind,
    ).toBe("rejected");
    expect(
      decide(accepted.state, { ...input, commandId: "stale" }, content).kind,
    ).toBe("rejected");
    expect(
      decide(
        initial,
        { ...input, runId: "00000000-0000-4000-8000-000000000099" },
        content,
      ).kind,
    ).toBe("rejected");
    for (const fields of [
      { maxSteps: 101 },
      { surprise: true },
      { clock: { wallTimeMs: NaN, activeTimeMs: 0 } },
    ])
      expect(decide(initial, { ...input, ...fields }, content).kind).toBe(
        "rejected",
      );
    expect(initial.revision).toBe(0);
  });
  it("reproduces the exact trace after serializing and restoring every checkpoint", () => {
    const content = testContent();
    let live = start(content);
    let restored = start(content);
    while (live.status !== "completed") {
      const input = command(
        live,
        live.wait
          ? {
              type: "wake",
              waitId: live.wait.id,
              clock: { wallTimeMs: 10_000, activeTimeMs: 5 },
            }
          : {},
      );
      const left = decide(live, input, content);
      const right = decide(restored, input, content);
      expect(right).toEqual(left);
      if (left.kind !== "accepted") throw new Error("Unexpected rejection");
      live = left.state;
      restored = unwrap(
        restoreState(JSON.parse(JSON.stringify(live)), content),
      );
      expect(decide(restored, input, content).kind).toBe("duplicate");
    }
  });
  it("uses the same engine for isolated simulation, with explicit mid-story starts", () => {
    const content = testContent();
    const play = start(content);
    const simulation = start(content, { mode: "simulation" });
    expect(step(content, simulation).events).toEqual(
      step(content, play).events,
    );
    const startAt = { ...content.story.entryPoint, blockId: "ending" };
    expect(
      initialize(content, {
        runId: play.runId,
        seed: 42,
        clock: play.clock,
        mode: "play",
        startAt,
      }).ok,
    ).toBe(false);
    expect(
      step(content, start(content, { mode: "simulation", startAt })).state
        .status,
    ).toBe("completed");
  });
});

describe("persistent deadlines", () => {
  function waiting(mode: "active" | "elapsed") {
    const story = linearStory();
    story.chapters[0]!.scenes[0]!.graph.blocks[1]!.config = {
      durationMs: 1200,
      mode,
    };
    const content = testContent(story);
    return {
      content,
      state: step(content, step(content, start(content)).state).state,
    };
  }
  it("catches up elapsed time after closing without a running JavaScript timer", () => {
    const { content, state } = waiting("elapsed");
    const restored = unwrap(
      restoreState(JSON.parse(JSON.stringify(state)), content),
    );
    expect(
      decide(
        restored,
        command(restored, {
          type: "wake",
          waitId: restored.wait!.id,
          clock: { wallTimeMs: 2201, activeTimeMs: 2 },
        }),
        content,
      ).kind,
    ).toBe("rejected");
    const input = command(restored, {
      type: "wake",
      waitId: restored.wait!.id,
      clock: { wallTimeMs: 999_999, activeTimeMs: 2 },
    });
    const next = decide(restored, input, content);
    expect(next.kind).toBe("accepted");
    if (next.kind === "accepted") {
      expect(next.state.wait).toBeNull();
      expect(decide(next.state, input, content).kind).toBe("duplicate");
    }
  });
  it("retains active waits while closed and excludes explicitly paused time", () => {
    const { content, state } = waiting("active");
    const paused = step(content, state, {
      type: "pause",
      clock: { wallTimeMs: 1100, activeTimeMs: 100 },
    }).state;
    const resumed = step(
      content,
      unwrap(restoreState(JSON.parse(JSON.stringify(paused)), content)),
      { type: "resume", clock: { wallTimeMs: 50_000, activeTimeMs: 1000 } },
    ).state;
    expect(resumed.wait!.dueAt).toBe(2102);
    expect(
      decide(
        resumed,
        command(resumed, {
          type: "wake",
          waitId: resumed.wait!.id,
          clock: { wallTimeMs: 100_000, activeTimeMs: 2101 },
        }),
        content,
      ).kind,
    ).toBe("rejected");
    expect(
      step(content, resumed, {
        type: "wake",
        waitId: resumed.wait!.id,
        clock: { wallTimeMs: 100_000, activeTimeMs: 2102 },
      }).state.status,
    ).toBe("running");
    expect(
      decide(
        paused,
        command(paused, { type: "wake", waitId: paused.wait!.id }),
        content,
      ).kind,
    ).toBe("rejected");
  });
  it("clamps wall-clock reversal and rejects an active clock reset", () => {
    const { content, state } = waiting("elapsed");
    const paused = step(content, state, {
      type: "pause",
      clock: { wallTimeMs: 900, activeTimeMs: 3 },
    }).state;
    expect(paused.clock.wallTimeMs).toBe(state.clock.wallTimeMs);
    expect(
      decide(
        paused,
        command(paused, {
          type: "resume",
          clock: { wallTimeMs: 1003, activeTimeMs: 0 },
        }),
        content,
      ).kind,
    ).toBe("rejected");
  });
});

describe("checkpoint integrity", () => {
  it("preserves incompatible or malformed input and rejects unknown versions and inconsistent projections", () => {
    const content = testContent();
    const state = step(content, step(content, start(content)).state).state;
    const variants: ((value: Record<string, unknown>) => void)[] = [
      (v) => {
        v.stateVersion = 2;
      },
      (v) => {
        v.engineVersion = "2.0.0";
      },
      (v) => {
        v.releaseId = "00000000-0000-4000-8000-000000000099";
      },
      (v) => {
        v.status = "completed";
      },
      (v) => {
        v.wait = null;
      },
      (v) => {
        v.receipts = {};
      },
      (v) => {
        v.variables = { "global:missing": { type: "boolean", value: true } };
      },
      (v) => {
        v.cursor = {
          chapterId: "chapter-1",
          sceneId: "missing",
          blockId: "arrival",
        };
      },
      (v) => {
        const conversations =
          v.conversations as NarrativeState["conversations"];
        v.conversations = {
          "lea-chat": [
            ...conversations["lea-chat"]!,
            ...conversations["lea-chat"]!,
          ],
        };
      },
    ];
    for (const mutate of variants) {
      const input: Record<string, unknown> = JSON.parse(JSON.stringify(state));
      mutate(input);
      const before = JSON.stringify(input);
      expect(restoreState(input, content).ok).toBe(false);
      expect(JSON.stringify(input)).toBe(before);
    }
  });
});
