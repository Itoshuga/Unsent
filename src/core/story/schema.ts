import { z } from "zod";
import { addressSchema, identifierSchema } from "./identifiers";
import { variableSchema } from "./variables";
import type { DeepReadonly } from "../shared/json";

export const FORMAT_VERSION = "1.0.0" as const;
export const blockSchema = z.strictObject({
  id: identifierSchema,
  type: identifierSchema,
  version: z.number().int().min(1),
  config: z.json(),
});
export const graphSchema = z.strictObject({
  sceneId: identifierSchema,
  entryBlockId: identifierSchema,
  blocks: z.array(blockSchema).min(1).max(20_000),
  edges: z
    .array(
      z.strictObject({
        id: identifierSchema,
        fromBlockId: identifierSchema,
        fromPortId: identifierSchema,
        toBlockId: identifierSchema,
      }),
    )
    .max(100_000),
});
export const characterSchema = z.strictObject({
  id: identifierSchema,
  displayName: z.string().min(1).max(80),
  avatarAssetId: identifierSchema.optional(),
});
export const conversationSchema = z.strictObject({
  id: identifierSchema,
  title: z.string().min(1).max(120),
  kind: z.enum(["private", "group"]),
  participantIds: z.array(identifierSchema).min(2).max(100),
});
export const assetSchema = z.strictObject({
  id: identifierSchema,
  mimeType: z.string().min(1).max(128),
  label: z.string().max(200).optional(),
});
export const metadataSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  synopsis: z.string().max(2000),
  description: z.string().max(20_000),
  language: z.string().min(2).max(64),
  genres: z.array(identifierSchema).max(20),
  tags: z.array(z.string().min(1).max(80)).max(50),
  ageRating: z.enum(["unrated", "all", "12", "16", "18"]),
  contentWarnings: z.array(z.string().min(1).max(200)).max(50),
  coverAssetId: identifierSchema.optional(),
});
export const settingsSchema = z.strictObject({
  playerCharacterId: identifierSchema,
  enabledApps: z.array(identifierSchema).min(1).max(32),
  themeId: identifierSchema,
  defaultPacing: z.enum(["standard", "slow", "fast"]),
});
export const storySchema = z.strictObject({
  formatVersion: z.literal(FORMAT_VERSION),
  storyId: z.uuid(),
  draftRevision: z.number().int().nonnegative(),
  metadata: metadataSchema,
  settings: settingsSchema,
  characters: z.array(characterSchema).min(1).max(1000),
  conversations: z.array(conversationSchema).max(1000),
  variables: z.array(variableSchema).max(10_000),
  assets: z.array(assetSchema).max(10_000),
  entryPoint: addressSchema,
  chapters: z
    .array(
      z.strictObject({
        id: identifierSchema,
        title: z.string().min(1).max(200),
        order: z.number().int().nonnegative(),
        scenes: z
          .array(
            z.strictObject({
              id: identifierSchema,
              title: z.string().min(1).max(200),
              graph: graphSchema,
            }),
          )
          .min(1)
          .max(1000),
      }),
    )
    .min(1)
    .max(1000),
});

export type StoryDocument = DeepReadonly<z.infer<typeof storySchema>>;
export type SceneGraph = DeepReadonly<z.infer<typeof graphSchema>>;
export type NarrativeBlock = DeepReadonly<z.infer<typeof blockSchema>>;
export type Character = DeepReadonly<z.infer<typeof characterSchema>>;
export type Conversation = DeepReadonly<z.infer<typeof conversationSchema>>;

export interface StoryIndex {
  readonly playerCharacterId: string;
  readonly characters: ReadonlyMap<string, Character>;
  readonly conversations: ReadonlyMap<string, Conversation>;
  readonly variables: StoryDocument["variables"];
  readonly assets: ReadonlyMap<string, StoryDocument["assets"][number]>;
  readonly sceneChapters: ReadonlyMap<string, string>;
  readonly blocksByScene: ReadonlyMap<string, ReadonlySet<string>>;
}
