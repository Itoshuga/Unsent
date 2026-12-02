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

const imageAsset = {
  id: "2acbe782-f917-41fb-b55a-7431ac21da5a",
  label: "Image",
  altText: "Un paysage",
  rightsBasis: "original" as const,
  source: "",
  mimeType: "image/webp" as const,
  state: "ready" as const,
  width: 1200,
  height: 800,
  bytes: 4200,
};
it("adopts an imported image without losing edits or undo and uses its revision for the next save", async () => {
  const requests: SaveScene[] = [];
  const { session, source, local } = fixture(async (request) => {
    requests.push(request);
    return {
      storyId: source.context.storyId,
      sceneId: source.scene.id,
      revision: request.expectedRevision + 1,
      intentHash: "a".repeat(64),
    };
  });
  add(session, "saved");
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const importing = session.importResource(async (revision, current, base) => {
    expect(revision).toBe(1);
    expect(current.scene.id).toBe(source.scene.id);
    expect(base.graph.blocks).toHaveLength(1);
    await pending;
    return { asset: imageAsset, revision: 3 };
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(session.getSnapshot().status).toBe("saving");
  add(session, "during-upload");
  await session.flush();
  expect(requests).toHaveLength(1);
  await expect(
    session.importResource(async () => ({ asset: imageAsset, revision: 3 })),
  ).rejects.toThrow("unavailable");
  release();
  await importing;
  expect(session.source.context.assets).toEqual([imageAsset]);
  expect(session.getSnapshot().document.graph.blocks).toHaveLength(2);
  expect(session.getSnapshot()).toMatchObject({
    revision: 3,
    dirty: true,
    canUndo: true,
  });
  expect(SceneSaveQueue.recover(local())?.revision).toBe(3);
  session.undo();
  expect(session.getSnapshot().document.graph.blocks).toHaveLength(1);
  session.redo();
  await session.flush();
  expect(requests[1]?.expectedRevision).toBe(3);
  expect(session.getSnapshot()).toMatchObject({ dirty: false, revision: 4 });
});
it("keeps recovery and blocks writes after a scene conflict during an image import", async () => {
  const { session } = fixture(async () => {
    throw Error("No write expected");
  });
  await expect(
    session.importResource(async () => {
      throw Error("conflict");
    }),
  ).rejects.toThrow("conflict");
  expect(session.getSnapshot().status).toBe("conflict");
  add(session, "local");
  await session.flush();
  expect(session.getSnapshot().dirty).toBe(true);
  expect(session.source.context.assets).toHaveLength(0);
});
it("allows a failed image import to be retried", async () => {
  const { session } = fixture(async () => {
    throw Error("No write expected");
  });
  await expect(
    session.importResource(async () => {
      throw Error("network");
    }),
  ).rejects.toThrow("network");
  expect(session.getSnapshot().status).toBe("ready");
  await session.importResource(async () => ({
    asset: imageAsset,
    revision: 2,
  }));
  expect(session.source.context.assets).toEqual([imageAsset]);
  expect(session.getSnapshot()).toMatchObject({ revision: 2, dirty: false });
});

it("groups typing into one undo step and starts a new step on focus changes", () => {
  const { session } = fixture(async () => {
    throw Error("No write expected");
  });
  add(session, "delay");
  const update = (durationMs: number) =>
    session.command(
      {
        type: "block.update",
        block: {
          id: "delay",
          type: "delay",
          version: 1,
          config: { durationMs, mode: "active" },
        },
      },
      "delay",
    );
  update(1);
  update(12);
  update(125);
  session.undo();
  expect(session.getSnapshot().document.graph.blocks[0]?.config).toMatchObject({
    durationMs: 0,
  });
  session.redo();
  expect(session.getSnapshot().document.graph.blocks[0]?.config).toMatchObject({
    durationMs: 125,
  });
  session.finishEdit();
  update(500);
  session.undo();
  expect(session.getSnapshot().document.graph.blocks[0]?.config).toMatchObject({
    durationMs: 125,
  });
});
it("adopts new characters without losing edits made while the resource transaction is in flight", async () => {
  const requests: SaveScene[] = [];
  const { session, source } = fixture(async (request) => {
    requests.push(request);
    return {
      storyId: source.context.storyId,
      sceneId: source.scene.id,
      revision: request.expectedRevision + 1,
      intentHash: "a".repeat(64),
    };
  });
  add(session, "first");
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  const resource = session.changeResources(async (revision, current, base) => {
    await wait;
    return {
      ...current,
      scene: { ...current.scene, graph: base.graph },
      layout: base.layout,
      context: {
        ...current.context,
        revision: revision + 1,
        characters: [
          ...current.context.characters,
          {
            ...current.context.characters[0]!,
            id: "emma",
            displayName: "Emma",
          },
        ],
      },
    };
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  add(session, "later");
  await session.flush();
  expect(requests).toHaveLength(1);
  release();
  await resource;
  expect(session.source.context.characters.some((c) => c.id === "emma")).toBe(
    true,
  );
  expect(session.getSnapshot()).toMatchObject({
    revision: 2,
    dirty: true,
    canUndo: true,
  });
  expect(session.getSnapshot().document.graph.blocks).toHaveLength(2);
  await session.flush();
  expect(requests[1]?.expectedRevision).toBe(2);
});

it("retains the active scene title and skips undo snapshots that would break a new incoming transition", async () => {
  const { session, source } = fixture(async (request) => ({
    storyId: source.context.storyId,
    sceneId: source.scene.id,
    revision: request.expectedRevision + 1,
    intentHash: "a".repeat(64),
  }));
  add(session, "target");
  add(session, "extra");
  await session.changeResources(
    async (revision, current, base) => ({
      ...current,
      scene: { ...current.scene, title: "Quai", graph: base.graph },
      layout: base.layout,
      incomingBlockIds: ["target"],
      context: { ...current.context, revision: revision + 1 },
    }),
    true,
  );
  expect(session.source.scene.title).toBe("Quai");
  session.undo();
  expect(
    session.getSnapshot().document.graph.blocks.map((block) => block.id),
  ).toEqual(["target"]);
  session.undo();
  expect(session.getSnapshot()).toMatchObject({
    canUndo: false,
    canRedo: true,
  });
  expect(
    session.getSnapshot().document.graph.blocks.map((block) => block.id),
  ).toEqual(["target"]);
  session.redo();
  expect(
    session.getSnapshot().document.graph.blocks.map((block) => block.id),
  ).toEqual(["target", "extra"]);
});
