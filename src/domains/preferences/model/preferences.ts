import { z } from "zod";

export const preferencesSchema = z.object({
  theme: z.enum(["system", "light", "dark"]),
  reduceMotion: z.boolean(),
});
export type Preferences = z.infer<typeof preferencesSchema>;
export const storedPreferencesSchema = z.object({
  schemaVersion: z.literal(1),
  revision: z.number().int().positive(),
  value: preferencesSchema,
});
export type StoredPreferences = z.infer<typeof storedPreferencesSchema>;
export const defaultPreferences: Preferences = {
  theme: "system",
  reduceMotion: false,
};
