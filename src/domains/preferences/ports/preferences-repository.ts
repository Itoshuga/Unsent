import type { Preferences, StoredPreferences } from "../model/preferences";

export type SavePreferencesResult =
  { status: "saved"; record: StoredPreferences } | { status: "conflict" };
export interface PreferencesRepository {
  load(): Promise<StoredPreferences | null>;
  save(
    value: Preferences,
    expectedRevision: number,
  ): Promise<SavePreferencesResult>;
}
