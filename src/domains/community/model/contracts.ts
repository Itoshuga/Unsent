import { z } from "zod";
import { metadataSchema } from "@/core/story/schema";
const revision = z.number().int().nonnegative();
const handle = z
  .string()
  .regex(/^[a-z][a-z0-9_]{2,29}$/)
  .refine(
    (v) =>
      ![
        "admin",
        "administrator",
        "support",
        "moderator",
        "unsent",
        "community",
      ].includes(v),
  );
export const profileInput = z.strictObject({
  kind: z.literal("profile"),
  commandId: z.uuid(),
  revision,
  handle,
  displayName: z.string().trim().min(1).max(60),
  biography: z.string().trim().max(1000),
  enabled: z.boolean(),
});
export const listingInput = z.strictObject({
  kind: z.literal("listing"),
  commandId: z.uuid(),
  revision,
  storyId: z.uuid(),
  releaseId: z.uuid(),
  completion: z.enum(["ongoing", "completed"]),
  durationMinutes: z.number().int().min(1).max(100000).nullable(),
  enabled: z.boolean(),
});
export const commandSchema = z.discriminatedUnion("kind", [
  profileInput,
  listingInput,
  z.strictObject({
    kind: z.literal("shelf"),
    commandId: z.uuid(),
    storyId: z.uuid(),
    field: z.enum(["favorite", "readLater"]),
    value: z.boolean(),
  }),
  z.strictObject({
    kind: z.literal("rating"),
    commandId: z.uuid(),
    storyId: z.uuid(),
    value: z.number().int().min(1).max(5).nullable(),
  }),
]);
export type CommunityCommand = z.infer<typeof commandSchema>;
type WithoutId<T> = T extends { commandId: string }
  ? Omit<T, "commandId">
  : never;
export type CommunityIntent = WithoutId<CommunityCommand>;
const timestamp = z.iso.datetime({ offset: true });
export const catalogCursorSchema = z.strictObject({
  id: z.uuid(),
  at: timestamp,
  score: z.number().finite(),
});
export const libraryCursorSchema = z.strictObject({
  id: z.uuid(),
  at: timestamp,
});
export const browseSchema = z.strictObject({
  kind: z.literal("browse").default("browse"),
  q: z.string().trim().max(120).default(""),
  genre: z.string().max(128).default(""),
  tag: z.string().max(80).default(""),
  language: z.string().max(64).default(""),
  age: z.enum(["", "all", "12", "16", "18"]).default(""),
  completion: z.enum(["", "ongoing", "completed"]).default(""),
  sort: z.enum(["new", "updated", "popular", "rating"]).default("new"),
  cursor: catalogCursorSchema.optional(),
});
export type Browse = z.infer<typeof browseSchema>;
export const cardSchema = z.object({
  storyId: z.uuid(),
  releaseId: z.uuid(),
  ownerId: z.uuid(),
  metadata: metadataSchema,
  chapterCount: z.number().int().positive(),
  completion: z.enum(["ongoing", "completed"]),
  durationMinutes: z.number().int().nullable(),
  createdAt: timestamp,
  updatedAt: timestamp,
  handle,
  displayName: z.string(),
  rating: z.number(),
  ratingCount: z.number().int(),
  favoriteCount: z.number().int(),
  playerCount: z.number().int(),
  featured: z.boolean(),
  number: z.number().int(),
});
export type StoryCard = z.infer<typeof cardSchema>;
export const catalogSchema = z.object({
  items: z.array(cardSchema.extend({ score: z.number() })).max(25),
  genres: z.array(z.string()),
  tags: z.array(z.string()),
  languages: z.array(z.string()),
  featured: z.array(cardSchema),
});
export const publicProfileSchema = z.object({
  handle,
  displayName: z.string(),
  biography: z.string(),
});
export const ownProfileSchema = z.object({
  user_id: z.uuid(),
  handle,
  display_name: z.string(),
  biography: z.string(),
  enabled: z.boolean(),
  revision,
  updated_at: timestamp,
});
export const manageSchema = z.object({
  profile: ownProfileSchema.nullable(),
  listings: z.array(
    z.object({
      story_id: z.uuid(),
      metadata: z.object({ title: metadataSchema.shape.title }),
      release_id: z.uuid(),
      revision,
      enabled: z.boolean(),
      completion: z.enum(["ongoing", "completed"]),
      duration_minutes: z.number().nullable(),
    }),
  ),
  releases: z
    .array(
      z.object({
        id: z.uuid(),
        story_id: z.uuid(),
        number: z.number().int(),
        visibility: z.enum(["private", "unlisted", "withdrawn", "blocked"]),
        metadata: z.object({ title: metadataSchema.shape.title }),
        chapter_count: z.number().int(),
      }),
    )
    .max(100),
});
export type Manage = z.infer<typeof manageSchema>;
export const detailSchema = z.object({
  card: cardSchema,
  shelf: z
    .object({ favorite: z.boolean(), read_later: z.boolean() })
    .nullable(),
  rating: z.number().int().nullable(),
  hasPlayed: z.boolean(),
  resume: z
    .object({ runId: z.uuid(), releaseId: z.uuid(), status: z.string() })
    .nullable(),
});
export type StoryDetail = z.infer<typeof detailSchema>;
export const libraryFilterSchema = z.enum([
  "recent",
  "favorites",
  "later",
  "playing",
  "completed",
]);
export const librarySchema = z.object({
  items: z
    .array(
      z.object({
        storyId: z.uuid(),
        favorite: z.boolean(),
        readLater: z.boolean(),
        runId: z.uuid().nullable(),
        releaseId: z.uuid().nullable(),
        status: z.string().nullable(),
        updatedAt: timestamp,
        metadata: metadataSchema.nullable(),
        newChapters: z.boolean(),
      }),
    )
    .max(25),
});
export type LibraryRow = z.infer<typeof librarySchema>["items"][number];
export function encodeCursor(
  value:
    z.infer<typeof catalogCursorSchema> | z.infer<typeof libraryCursorSchema>,
) {
  return btoa(JSON.stringify(value))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/g, "");
}
export function decodeCursor<T>(
  value: string | undefined,
  schema: z.ZodType<T>,
): T | undefined {
  if (!value) return undefined;
  if (value.length > 512 || !/^[A-Za-z0-9_-]+$/.test(value))
    throw Error("invalid");
  try {
    return schema.parse(
      JSON.parse(atob(value.replaceAll("-", "+").replaceAll("_", "/"))),
    );
  } catch {
    throw Error("invalid");
  }
}
