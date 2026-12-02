import { z } from "zod";
import { identifierSchema } from "@/core/story/identifiers";
import { variableSchema } from "@/core/story/variables";
import { conversationSchema, settingsSchema } from "@/core/story/schema";
import {
  draftCharacterSchema,
  draftMetadataSchema,
  draftAssetSchema,
  draftSceneSchema,
  draftGraphSchema,
} from "@/domains/stories/model/schema";
import type { DeepReadonly } from "@/core/shared/json";
export const canvasCoordinateLimit = 1_000_000;
const coordinate = z
  .number()
  .finite()
  .min(-canvasCoordinateLimit)
  .max(canvasCoordinateLimit);
export const pointSchema = z.strictObject({
  id: identifierSchema,
  x: coordinate,
  y: coordinate,
});
export const layoutSchema = z.strictObject({
  version: z.literal(1),
  nodes: z.array(pointSchema).max(20_000),
  viewport: z
    .strictObject({
      x: coordinate,
      y: coordinate,
      zoom: z.number().min(0.075).max(4),
    })
    .nullable(),
});
export const contextSchema = z.strictObject({
  storyId: z.uuid(),
  revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  metadata: draftMetadataSchema,
  settings: settingsSchema,
  chapters: z
    .array(
      z.strictObject({
        id: identifierSchema,
        title: z.string(),
        scenes: z
          .array(
            z.strictObject({
              id: identifierSchema,
              title: z.string(),
              blockIds: z.array(identifierSchema).max(20_000),
            }),
          )
          .max(1000),
      }),
    )
    .max(1000),
  characters: z.array(draftCharacterSchema).max(1000),
  conversations: z.array(conversationSchema).max(1000),
  variables: z.array(variableSchema).max(10_000),
  assets: z.array(draftAssetSchema).max(500),
});
export const studioSceneSchema = z.strictObject({
  context: contextSchema,
  chapterId: identifierSchema,
  scene: draftSceneSchema,
  layout: layoutSchema,
  incomingBlockIds: z.array(identifierSchema).max(20_000),
});
export const sceneDocumentSchema = z.strictObject({
  graph: draftGraphSchema,
  layout: layoutSchema,
});
export const saveSceneSchema = z.strictObject({
  commandId: z.uuid(),
  expectedRevision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  graph: draftGraphSchema.nullable(),
  layout: layoutSchema,
});
export type StudioContext = DeepReadonly<z.infer<typeof contextSchema>>;
export type StudioScene = DeepReadonly<z.infer<typeof studioSceneSchema>>;
export type SceneDocument = DeepReadonly<z.infer<typeof sceneDocumentSchema>>;
export type SceneLayout = SceneDocument["layout"];
export type StudioGraph = SceneDocument["graph"];
export type SaveScene = z.infer<typeof saveSceneSchema>;
export const emptyLayout = (): SceneLayout => ({
  version: 1,
  nodes: [],
  viewport: null,
});
