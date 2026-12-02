import { z } from "zod";
import {
  blockSchema,
  characterSchema,
  conversationSchema,
  graphSchema,
  metadataSchema,
  settingsSchema,
} from "@/core/story/schema";
import { identifierSchema } from "@/core/story/identifiers";
import { variableSchema } from "@/core/story/variables";
import type { DeepReadonly } from "@/core/shared/json";

export const draftCharacterSchema = characterSchema.extend({
  biography: z.string().max(4000).default(""),
  fictionalPhone: z.string().max(40).default(""),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .default("#386b34"),
});
export const draftBlockSchema = blockSchema.extend({
  draft: z.literal(true).optional(),
});
export type DraftBlock = DeepReadonly<z.infer<typeof draftBlockSchema>>;
export const draftGraphSchema = graphSchema.extend({
  entryBlockId: identifierSchema.nullable(),
  blocks: z.array(draftBlockSchema).max(20_000),
});
export const draftSceneSchema = z.strictObject({
  id: identifierSchema,
  title: z.string().trim().min(1).max(200),
  graph: draftGraphSchema,
});
export const draftChapterSchema = z.strictObject({
  id: identifierSchema,
  title: z.string().trim().min(1).max(200),
  scenes: z.array(draftSceneSchema).max(1000),
});
export const draftAssetSchema = z.strictObject({
  id: z.uuid(),
  label: z.string().trim().min(1).max(200),
  altText: z.string().trim().min(1).max(500),
  rightsBasis: z.enum(["original", "licensed", "public-domain"]),
  source: z.string().max(2000),
  mimeType: z.literal("image/webp"),
  state: z.enum(["pending", "ready", "deleting"]),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  bytes: z.number().int().positive(),
});
export const draftMetadataSchema = metadataSchema.extend({
  language: z
    .string()
    .min(2)
    .max(64)
    .refine((value) => {
      try {
        return Intl.getCanonicalLocales(value).length === 1;
      } catch {
        return false;
      }
    }),
});
export const draftSchema = z.strictObject({
  draftVersion: z.literal(1),
  storyId: z.uuid(),
  revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  metadata: draftMetadataSchema,
  settings: settingsSchema,
  entrySceneId: identifierSchema.nullable(),
  chapters: z.array(draftChapterSchema).max(1000),
  characters: z.array(draftCharacterSchema).min(1).max(1000),
  conversations: z.array(conversationSchema).max(1000),
  variables: z.array(variableSchema).max(10_000),
  assets: z.array(draftAssetSchema).max(500),
});
export type Draft = DeepReadonly<z.infer<typeof draftSchema>>;
export type MutableDraft = z.infer<typeof draftSchema>;
export type DraftCharacter = z.infer<typeof draftCharacterSchema>;
export type DraftChapter = z.infer<typeof draftChapterSchema>;
export type DraftScene = z.infer<typeof draftSceneSchema>;
export type DraftAsset = z.infer<typeof draftAssetSchema>;
export type IdFactory = () => string;

export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("metadata.update"),
    metadata: draftMetadataSchema,
    entrySceneId: identifierSchema.nullable(),
  }),
  z.strictObject({
    type: z.literal("settings.update"),
    settings: settingsSchema,
  }),
  z.strictObject({
    type: z.literal("chapter.create"),
    title: z.string().trim().min(1).max(200),
  }),
  z.strictObject({
    type: z.literal("chapter.rename"),
    id: identifierSchema,
    title: z.string().trim().min(1).max(200),
    beforeId: identifierSchema.nullable().optional(),
  }),
  z.strictObject({
    type: z.literal("chapter.move"),
    id: identifierSchema,
    direction: z.enum(["up", "down"]),
  }),
  z.strictObject({
    type: z.literal("chapter.duplicate"),
    id: identifierSchema,
    title: z.string().trim().min(1).max(200),
  }),
  z.strictObject({ type: z.literal("chapter.delete"), id: identifierSchema }),
  z.strictObject({
    type: z.literal("chapter.place"),
    id: identifierSchema,
    beforeId: identifierSchema.nullable(),
  }),
  z.strictObject({
    type: z.literal("scene.create"),
    chapterId: identifierSchema,
    title: z.string().trim().min(1).max(200),
  }),
  z.strictObject({
    type: z.literal("scene.update"),
    id: identifierSchema,
    chapterId: identifierSchema,
    title: z.string().trim().min(1).max(200),
    beforeId: identifierSchema.nullable().optional(),
  }),
  z.strictObject({
    type: z.literal("scene.move"),
    id: identifierSchema,
    direction: z.enum(["up", "down"]),
  }),
  z.strictObject({
    type: z.literal("scene.duplicate"),
    id: identifierSchema,
    title: z.string().trim().min(1).max(200),
  }),
  z.strictObject({ type: z.literal("scene.delete"), id: identifierSchema }),
  z.strictObject({
    type: z.literal("scene.place"),
    id: identifierSchema,
    chapterId: identifierSchema,
    beforeId: identifierSchema.nullable(),
  }),
  z.strictObject({
    type: z.literal("character.save"),
    character: draftCharacterSchema,
  }),
  z.strictObject({ type: z.literal("character.delete"), id: identifierSchema }),
  z.strictObject({
    type: z.literal("conversation.save"),
    conversation: conversationSchema,
  }),
  z.strictObject({
    type: z.literal("conversation.delete"),
    id: identifierSchema,
  }),
  z.strictObject({
    type: z.literal("variable.save"),
    originalKey: z.string().max(400).nullable(),
    variable: variableSchema,
  }),
  z.strictObject({
    type: z.literal("variable.delete"),
    key: z.string().min(1).max(400),
  }),
]);
export type DraftCommand = z.infer<typeof commandSchema>;
