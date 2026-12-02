import { defineBlock } from "../definition";
import { diagnostic } from "../../shared/diagnostics";
import { transitionSchema } from "./schema";
import { executeTransition } from "./executor";
export const transitionBlock = defineBlock({
  type: "scene.transition",
  version: 1,
  category: "system",
  schema: transitionSchema,
  ports: () => [],
  draftPorts: () => [],
  validate({ target }, { story }) {
    if (story.sceneChapters.get(target.sceneId) !== target.chapterId)
      return [diagnostic("transition.invalid_scene", ["target"])];
    const blocks = story.blocksByScene.get(target.sceneId);
    return blocks && !blocks.has(target.blockId)
      ? [diagnostic("transition.invalid_block", ["target", "blockId"])]
      : [];
  },
  execute: executeTransition,
});
