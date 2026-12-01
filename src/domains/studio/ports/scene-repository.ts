import type { SaveScene, StudioScene } from "../model/schema";
export interface SceneReceipt {
  storyId: string;
  sceneId: string;
  revision: number;
  intentHash: string;
}
export interface SceneRepository {
  load(storyId: string, sceneId: string): Promise<StudioScene | null>;
  receipt(
    commandId: string,
    storyId: string,
    sceneId: string,
    hash: string,
  ): Promise<SceneReceipt | null>;
  save(
    storyId: string,
    sceneId: string,
    input: SaveScene,
    hash: string,
  ): Promise<SceneReceipt>;
}
