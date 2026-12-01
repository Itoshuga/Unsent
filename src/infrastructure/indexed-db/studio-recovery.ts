import { openDB, type DBSchema } from "idb";
import {
  recoverySchema,
  type RecoveryRecord,
} from "@/domains/studio/model/save-queue";
interface StudioDatabase extends DBSchema {
  sessions: {
    key: string;
    value: RecoveryRecord;
    indexes: { owner: string; scene: [string, string, string] };
  };
}
const databaseName = "unsent-studio-recovery";
const open = () =>
  openDB<StudioDatabase>(databaseName, 1, {
    upgrade(db) {
      const store = db.createObjectStore("sessions", { keyPath: "sessionId" });
      store.createIndex("owner", "ownerId");
      store.createIndex("scene", ["ownerId", "storyId", "sceneId"]);
    },
    blocking(_a, _b, event) {
      (event.target as IDBDatabase).close();
    },
  });
export const studioRecovery = {
  async list(ownerId: string, storyId: string, sceneId: string) {
    const db = await open();
    try {
      const rows = await db.getAllFromIndex("sessions", "scene", [
        ownerId,
        storyId,
        sceneId,
      ]);
      return rows
        .flatMap((r) => {
          const parsed = recoverySchema.safeParse(r);
          return parsed.success && Date.now() - r.updatedAt < 7 * 86400_000
            ? [parsed.data]
            : [];
        })
        .sort((a, b) => b.updatedAt - a.updatedAt);
    } finally {
      db.close();
    }
  },
  async save(value: RecoveryRecord) {
    const db = await open();
    try {
      await db.put("sessions", value);
    } finally {
      db.close();
    }
  },
  async remove(sessionId: string) {
    const db = await open();
    try {
      await db.delete("sessions", sessionId);
    } finally {
      db.close();
    }
  },
  async clearOwner(ownerId: string) {
    const db = await open();
    try {
      const tx = db.transaction("sessions", "readwrite");
      for (const key of await tx.store.index("owner").getAllKeys(ownerId))
        await tx.store.delete(key);
      await tx.done;
    } finally {
      db.close();
    }
  },
};
