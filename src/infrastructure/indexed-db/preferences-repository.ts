import { openDB, type DBSchema } from "idb";
import {
  preferencesSchema,
  storedPreferencesSchema,
  type StoredPreferences,
} from "@/domains/preferences/model/preferences";
import type { PreferencesRepository } from "@/domains/preferences/ports/preferences-repository";

interface DeviceDatabase extends DBSchema {
  settings: { key: string; value: StoredPreferences };
}
export const deviceDatabaseName = "unsent-device";

async function openDeviceDatabase() {
  return openDB<DeviceDatabase>(deviceDatabaseName, 1, {
    upgrade(db) {
      db.createObjectStore("settings");
    },
    blocking(_currentVersion, _blockedVersion, event) {
      (event.target as IDBDatabase).close();
    },
  });
}

export function createPreferencesRepository(): PreferencesRepository {
  return {
    async load() {
      const db = await openDeviceDatabase();
      try {
        const record = await db.get("settings", "device");
        return record ? storedPreferencesSchema.parse(record) : null;
      } finally {
        db.close();
      }
    },
    async save(value, expectedRevision) {
      const validated = preferencesSchema.parse(value);
      const db = await openDeviceDatabase();
      const transaction = db.transaction("settings", "readwrite");
      try {
        const raw = await transaction.store.get("device");
        const previous = raw ? storedPreferencesSchema.parse(raw) : null;
        if ((previous?.revision ?? 0) !== expectedRevision) {
          await transaction.done;
          return { status: "conflict" };
        }
        const record: StoredPreferences = {
          schemaVersion: 1,
          revision: expectedRevision + 1,
          value: validated,
        };
        await transaction.store.put(record, "device");
        await transaction.done;
        return { status: "saved", record };
      } catch (error) {
        try {
          transaction.abort();
        } catch {
          /* The browser may already have aborted the transaction. */
        }
        await transaction.done.catch(() => undefined);
        throw error;
      } finally {
        db.close();
      }
    },
  };
}
