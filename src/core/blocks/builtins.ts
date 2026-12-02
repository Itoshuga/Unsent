import { createBlockRegistry } from "./registry";
import { conversationStartBlock } from "./conversation-start/definition";
import { messageBlock } from "./message/definition";
import { choiceBlock } from "./choice/definition";
import { conditionBlock } from "./condition/definition";
import { assignmentBlock } from "./variable/definition";
import { delayBlock } from "./delay/definition";
import { transitionBlock } from "./transition/definition";
import { endingBlock } from "./end/definition";
import { chapterWaitBlock } from "./chapter-wait/definition";

import { imageBlock } from "./image/definition";

export const builtinModules = Object.freeze([
  conversationStartBlock,
  messageBlock,
  imageBlock,
  choiceBlock,
  conditionBlock,
  assignmentBlock,
  delayBlock,
  transitionBlock,
  endingBlock,
  chapterWaitBlock,
]);
export const builtinRegistry = createBlockRegistry(builtinModules);
