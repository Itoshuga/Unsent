import { conversationStartEditor } from "./conversation-start/editor";
import { messageEditor } from "./message/editor";
import { choiceEditor } from "./choice/editor";
import { conditionEditor } from "./condition/editor";
import { variableEditor } from "./variable/editor";
import { delayEditor } from "./delay/editor";
import { transitionEditor } from "./transition/editor";
import { endEditor } from "./end/editor";
import { chapterWaitEditor } from "./chapter-wait/editor";
import { imageEditor } from "./image/editor";
export const blockContributions = [
  conversationStartEditor,
  messageEditor,
  imageEditor,
  choiceEditor,
  conditionEditor,
  variableEditor,
  delayEditor,
  transitionEditor,
  endEditor,
  chapterWaitEditor,
] as const;
export const blockContribution = (type: string) =>
  blockContributions.find((c) => c.type === type);
