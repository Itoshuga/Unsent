import { openDB, type DBSchema } from "idb";
import type {
  LocalRun,
  RunRepository,
} from "@/domains/player/ports/run-repository";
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
  sources: { key: string; value: LocalRun["source"] };
  runs: { key: string; value: Stored; indexes: { owner: string } };
  messages: {
    key: [string, number];
    value: { key: string; conversationId: string; message: Message };
    indexes: { run: string };
  };
}
const open = () =>
  openDB<PlayerDB>("unsent-player", 1, {
    upgrade(db) {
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
export const playerRepository: RunRepository & {
  clearOwner(ownerId: string): Promise<void>;
} = {
  async load(key) {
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
  async commit(expected, next) {
    const db = await open();
    try {
      const tx = db.transaction(["runs", "messages", "sources"], "readwrite");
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
  async remove(key, expected) {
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
  async clearOwner(ownerId) {
    const db = await open();
    try {
      const tx = db.transaction(["runs", "messages", "sources"], "readwrite");
      for (const run of await tx
        .objectStore("runs")
        .index("owner")
        .getAll(ownerId)) {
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
