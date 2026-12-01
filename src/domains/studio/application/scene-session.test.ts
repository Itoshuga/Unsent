import { expect, it } from "vitest";
import { createDraft } from "@/domains/stories/model/create";
import { studioSceneFromDraft } from "../model/from-draft";
import { SceneSession, type SessionPorts } from "./scene-session";
import { SceneSaveQueue } from "../model/save-queue";
import type { SceneReceipt } from "../ports/scene-repository";
import type { SaveScene } from "../model/schema";
function fixture(
  send: SessionPorts["send"],
  localPorts: Partial<Pick<SessionPorts, "saveLocal" | "removeLocal">> = {},
) {
  let ordinal = 0;
  const draft = createDraft(
    {
      storyId: "f856eff0-81d4-47b6-883e-29b49e847102",
      title: "World",
      language: "fr",
      playerName: "Player",
      chapterTitle: "Chapter",
      sceneTitle: "Scene",
    },
    () => `id-${++ordinal}`,
  );
  if (!draft.ok) throw Error("fixture");
  const source = studioSceneFromDraft(
    draft.value,
    draft.value.chapters[0]!.scenes[0]!.id,
  );
  let local: unknown;
  const session = new SceneSession(
    source,
    "36abfede-7e39-480a-ab41-601859ff5711",
    {
      id: () =>
        `00000000-0000-4000-8000-${String(++ordinal).padStart(12, "0")}`,
      now: () => 1,
      send,
      saveLocal: async (r) => {
        local = r;
      },
      removeLocal: async () => {
        local = null;
      },
      ...localPorts,
    },
  );
  return { source, session, local: () => local };
}
const add = (s: SceneSession, id: string) =>
  s.command({
    type: "block.add",
    block: {
      id,
      type: "delay",
      version: 1,
      config: { durationMs: 0, mode: "active" },
    },
    position: { id, x: 0, y: 0 },
  });
it("holds the exact request across an interrupted response and saves later edits after acknowledgement", async () => {
  const requests: SaveScene[] = [];
  let resolve: ((receipt: SceneReceipt) => void) | undefined;
  const { session, source, local } = fixture(async (request) => {
    requests.push(request);
    if (requests.length === 1) throw Error("network");
    return new Promise((r) => {
      resolve = r;
    });
  });
  expect(add(session, "first").ok).toBe(true);
  await session.flush();
  expect(session.getSnapshot().status).toBe("offline");
  expect(local()).toBeTruthy();
  const sending = session.flush();
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
  expect(requests[1]).toEqual(requests[0]);
  expect(add(session, "later").ok).toBe(true);
  resolve!({
    storyId: source.context.storyId,
    sceneId: source.scene.id,
    revision: 1,
    intentHash: "a".repeat(64),
  });
  await sending;
  expect(session.getSnapshot().document.graph.blocks).toHaveLength(2);
  expect(session.getSnapshot().dirty).toBe(true);
  expect(session.getSnapshot().revision).toBe(1);
  expect(SceneSaveQueue.recover(local())?.pending).toBeNull();
  const next = session.flush();
  await new Promise((r) => setTimeout(r, 0));
  expect(requests[2]?.expectedRevision).toBe(1);
  expect(requests[2]?.commandId).not.toBe(requests[0]?.commandId);
  resolve!({
    storyId: source.context.storyId,
    sceneId: source.scene.id,
    revision: 2,
    intentHash: "b".repeat(64),
  });
  await next;
  expect(session.getSnapshot().dirty).toBe(false);
  expect(local()).toBeNull();
});
it("stops on a conflict, preserves recovery, and refuses an incoherent pending snapshot", async () => {
  let sends = 0;
  const { session, local } = fixture(async () => {
    sends++;
    throw Error("conflict");
  });
  add(session, "first");
  await session.flush();
  await session.flush();
  expect(sends).toBe(1);
  expect(session.getSnapshot().status).toBe("conflict");
  const recovery = SceneSaveQueue.recover(local());
  expect(recovery?.document.graph.blocks).toHaveLength(1);
  const raw = JSON.parse(JSON.stringify(local()));
  raw.pending.request.expectedRevision = 100;
  expect(SceneSaveQueue.recover(raw)).toBeNull();
});

it("waits for queued recovery cleanup when undo returns to the saved document", async () => {
  let release: (() => void) | undefined,
    removed = false;
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  const { session } = fixture(
    async () => {
      throw Error("No remote write expected");
    },
    {
      saveLocal: () => delayed,
      removeLocal: async () => {
        removed = true;
      },
    },
  );
  expect(add(session, "discarded").ok).toBe(true);
  session.undo();
  expect(session.getSnapshot().dirty).toBe(false);
  expect(session.getSnapshot().localPending).toBe(true);
  await Promise.resolve();
  expect(removed).toBe(false);
  release!();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(removed).toBe(true);
  expect(session.getSnapshot().localPending).toBe(false);
});
