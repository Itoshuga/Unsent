import {
  controlOf,
  messagesAfter,
  type OutboxBatch,
} from "@/domains/progression/model/checkpoint";
import type { NarrativeEvent } from "@/core";
import { canonicalJson } from "@/core/shared/json";
import { openDB, type DBSchema } from "idb";
import type { LocalRun } from "@/domains/player/ports/run-repository";
import {
  playerSourceSchema,
  preparePlayer,
} from "@/domains/player/model/source";
import { phoneSchema } from "@/domains/player/model/phone";
import { clockSchema } from "@/core/engine/schema";
import { restoreState, type NarrativeState } from "@/core";
type Message = NarrativeState["conversations"][string][number];
type Stored = Omit<LocalRun, "state" | "source"> & {
  state: Omit<NarrativeState, "conversations">;
};
interface PlayerDB extends DBSchema {
  outbox: { key: string; value: OutboxBatch; indexes: { run: string } };
  sync: {
    key: string;
    value: {
      head: number;
      version: number;
      clockTime?: number;
      sequence?: number;
      phoneHash?: string;
    };
  };
  archives: { key: string; value: LocalRun; indexes: { owner: string } };
  sources: { key: string; value: LocalRun["source"] };
  runs: { key: string; value: Stored; indexes: { owner: string } };
  messages: {
    key: [string, number];
    value: { key: string; conversationId: string; message: Message };
    indexes: { run: string };
  };
}
const open = () =>
  openDB<PlayerDB>("unsent-player", 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 2) {
        const outbox = db.createObjectStore("outbox", { keyPath: "id" });
        outbox.createIndex("run", "key");
        db.createObjectStore("sync");
        const archives = db.createObjectStore("archives", { keyPath: "key" });
        archives.createIndex("owner", "ownerId");
      }
      if (oldVersion >= 1) return;
      db.createObjectStore("sources");
      const runs = db.createObjectStore("runs", { keyPath: "key" });
      runs.createIndex("owner", "ownerId");
      const messages = db.createObjectStore("messages", {
        keyPath: ["key", "message.sequence"],
      });
      messages.createIndex("run", "key");
    },
    blocking(_a, _b, event) {
      (event.target as IDBDatabase).close();
    },
  });
export const playerRepository = {
  async load(key: string): Promise<LocalRun | null> {
    const db = await open();
    try {
      const tx = db.transaction(["runs", "messages", "sources"], "readonly"),
        raw = await tx.objectStore("runs").get(key);
      if (!raw) {
        await tx.done;
        return null;
      }
      const storedSource = await tx.objectStore("sources").get(key);
      const rows = await tx.objectStore("messages").index("run").getAll(key);
      await tx.done;
      const source = playerSourceSchema.parse(storedSource),
        phone = phoneSchema.parse(raw.phone),
        content = preparePlayer(source, raw.releaseId);
      if (!content.ok) throw Error("incompatible");
      const conversations: Record<string, Message[]> = Object.fromEntries(
        source.story.conversations.map((c) => [c.id, []]),
      );
      for (const row of rows.sort(
        (a, b) => a.message.sequence - b.message.sequence,
      )) {
        if (!conversations[row.conversationId]) throw Error("incompatible");
        conversations[row.conversationId]!.push(row.message);
      }
      const restored = restoreState(
        { ...raw.state, conversations },
        content.value,
      );
      if (!restored.ok) throw Error("incompatible");
      const observedClock = clockSchema.parse(raw.observedClock);
      if (
        observedClock.activeTimeMs < restored.value.clock.activeTimeMs ||
        observedClock.wallTimeMs < restored.value.clock.wallTimeMs
      )
        throw Error("incompatible");
      return { ...raw, source, phone, observedClock, state: restored.value };
    } finally {
      db.close();
    }
  },
  async commit(
    expected: number | null,
    next: LocalRun,
    events: readonly NarrativeEvent[] = [],
  ) {
    const db = await open();
    try {
      const tx = db.transaction(
        ["runs", "messages", "sources", "outbox", "sync"],
        "readwrite",
      );
      try {
        const previous = await tx.objectStore("runs").get(next.key);
        if ((previous?.version ?? null) !== expected) {
          tx.abort();
          await tx.done.catch(() => undefined);
          throw Error("conflict");
        }
        const { conversations, ...state } = next.state;
        const { source, ...control } = next;
        const replacing = previous && previous.state.runId !== state.runId;
        if (replacing) {
          for (const k of await tx
            .objectStore("messages")
            .index("run")
            .getAllKeys(next.key))
            await tx.objectStore("messages").delete(k);
        }
        if (!previous || replacing)
          await tx.objectStore("sources").put(source, next.key);
        await tx.objectStore("runs").put({ ...control, state });
        for (const [conversationId, messages] of Object.entries(conversations))
          for (const message of messages)
            if (
              message.sequence >
              (replacing ? 0 : (previous?.state.lastSequence ?? 0))
            )
              await tx
                .objectStore("messages")
                .add({ key: next.key, conversationId, message });
        if (next.published) {
          const info = await tx.objectStore("sync").get(next.key),
            pending = await tx
              .objectStore("outbox")
              .index("run")
              .getAll(next.key);
          const latestClock = pending.reduce(
            (last, b) => Math.max(last, b.control.observedClock.wallTimeMs),
            info?.clockTime ?? 0,
          );
          const meaningful =
            !previous ||
            next.state.lastSequence !== previous.state.lastSequence ||
            canonicalJson(next.phone) !== canonicalJson(previous.phone);
          // Clock observations remain durable locally every two seconds. Sampling
          // their upload avoids an ever-growing queue on high-latency networks.
          if (
            meaningful ||
            next.observedClock.wallTimeMs - latestClock >= 10000
          ) {
            const batch: OutboxBatch = {
              id: crypto.randomUUID(),
              key: next.key,
              runId: next.state.runId,
              releaseId: next.releaseId,
              parentId: next.parentRunId ?? null,
              control: controlOf(next),
              messages: messagesAfter(next, previous?.state.lastSequence ?? 0),
              events,
              localVersion: next.version,
              expectedHead: (info?.head ?? -1) + pending.length,
            };
            await tx.objectStore("outbox").add(batch);
          }
        }
        await tx.done;
      } catch (error) {
        try {
          tx.abort();
        } catch {
          /* The transaction may already have aborted. */
        }
        await tx.done.catch(() => undefined);
        throw error;
      }
    } finally {
      db.close();
    }
  },
  async remove(key: string, expected: number) {
    const db = await open();
    try {
      const tx = db.transaction(["runs", "messages", "sources"], "readwrite");
      const existing = await tx.objectStore("runs").get(key);
      if (existing?.version !== expected) {
        tx.abort();
        await tx.done.catch(() => undefined);
        throw Error("conflict");
      }
      for (const k of await tx
        .objectStore("messages")
        .index("run")
        .getAllKeys(key))
        await tx.objectStore("messages").delete(k);
      await tx.objectStore("runs").delete(key);
      await tx.objectStore("sources").delete(key);
      await tx.done;
    } finally {
      db.close();
    }
  },
  async pending(key: string) {
    const db = await open();
    try {
      return (await db.getAllFromIndex("outbox", "run", key)).sort(
        (a, b) => a.localVersion - b.localVersion,
      );
    } finally {
      db.close();
    }
  },
  async syncInfo(key: string) {
    const db = await open();
    try {
      return (await db.get("sync", key)) ?? { head: -1, version: -1 };
    } finally {
      db.close();
    }
  },
  async acknowledge(batch: OutboxBatch, head: number) {
    const db = await open();
    try {
      const tx = db.transaction(["outbox", "sync"], "readwrite");
      const pending = await tx.objectStore("outbox").get(batch.id);
      if (pending) {
        const info = await tx.objectStore("sync").get(batch.key);
        if (
          (info?.head ?? -1) !== batch.expectedHead ||
          head !== batch.expectedHead + 1
        ) {
          tx.abort();
          await tx.done.catch(() => undefined);
          throw Error("conflict");
        }
        await tx.objectStore("sync").put(
          {
            head,
            version: batch.localVersion,
            clockTime: batch.control.observedClock.wallTimeMs,
            sequence: batch.control.state.lastSequence,
            phoneHash: canonicalJson(batch.control.phone),
          },
          batch.key,
        );
        await tx.objectStore("outbox").delete(batch.id);
      }
      await tx.done;
    } finally {
      db.close();
    }
  },
  async listPublished(ownerId: string) {
    const db = await open();
    try {
      return (await db.getAllFromIndex("runs", "owner", ownerId))
        .filter((r) => r.published)
        .map((r) => ({
          key: r.key,
          runId: r.state.runId,
          releaseId: r.releaseId,
          updatedAt: r.updatedAt,
        }));
    } finally {
      db.close();
    }
  },
  async adopt(next: LocalRun, head: number, expected: number | null) {
    const archive = expected === null ? null : await this.load(next.key);
    const db = await open();
    try {
      const tx = db.transaction(
        ["runs", "sources", "messages", "outbox", "sync", "archives"],
        "readwrite",
      );
      const previous = await tx.objectStore("runs").get(next.key);
      if ((previous?.version ?? null) !== expected) {
        tx.abort();
        await tx.done.catch(() => undefined);
        throw Error("conflict");
      }
      if (archive)
        await tx.objectStore("archives").put({
          ...archive,
          key: archive.key + ":archive:" + crypto.randomUUID(),
        });
      for (const k of await tx
        .objectStore("messages")
        .index("run")
        .getAllKeys(next.key))
        await tx.objectStore("messages").delete(k);
      for (const k of await tx
        .objectStore("outbox")
        .index("run")
        .getAllKeys(next.key))
        await tx.objectStore("outbox").delete(k);
      const { conversations, ...state } = next.state;
      void conversations;
      const { source, ...control } = next;
      await tx.objectStore("runs").put({ ...control, state });
      await tx.objectStore("sources").put(source, next.key);
      for (const row of messagesAfter(next, 0))
        await tx.objectStore("messages").add({ key: next.key, ...row });
      await tx.objectStore("sync").put(
        {
          head,
          version: next.version,
          clockTime: next.observedClock.wallTimeMs,
          sequence: next.state.lastSequence,
          phoneHash: canonicalJson(next.phone),
        },
        next.key,
      );
      await tx.done;
    } finally {
      db.close();
    }
  },
  async archives(ownerId: string) {
    const db = await open();
    try {
      return await db.getAllFromIndex("archives", "owner", ownerId);
    } finally {
      db.close();
    }
  },
  async clearOwner(ownerId: string) {
    const db = await open();
    try {
      const tx = db.transaction(
        ["runs", "messages", "sources", "outbox", "sync"],
        "readwrite",
      );
      for (const run of await tx
        .objectStore("runs")
        .index("owner")
        .getAll(ownerId)) {
        if (
          run.published &&
          (await tx.objectStore("outbox").index("run").count(run.key)) > 0
        )
          continue;
        await tx.objectStore("sync").delete(run.key);
        for (const k of await tx
          .objectStore("messages")
          .index("run")
          .getAllKeys(run.key))
          await tx.objectStore("messages").delete(k);
        await tx.objectStore("runs").delete(run.key);
        await tx.objectStore("sources").delete(run.key);
      }
      await tx.done;
    } finally {
      db.close();
    }
  },
};
