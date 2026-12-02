import type { StoryIndex } from "@/core/story/schema";
import type { DeepReadonly, JsonValue } from "@/core/shared/json";
/** Unfinished blocks may omit fields, but a filled reference must still exist. */
export function validDraftReferences(
  config: DeepReadonly<JsonValue>,
  story: StoryIndex,
): boolean {
  const pending: DeepReadonly<JsonValue>[] = [config];
  while (pending.length) {
    const value = pending.pop();
    if (!value || typeof value !== "object") continue;
    if (Array.isArray(value)) {
      pending.push(...value);
      continue;
    }
    const o = value as Readonly<Record<string, DeepReadonly<JsonValue>>>;
    const filled = (key: string) =>
      typeof o[key] === "string" && o[key] !== "" ? (o[key] as string) : null;
    const conversation = filled("conversationId"),
      sender = filled("senderId"),
      asset = filled("assetId"),
      variable = filled("variableId");
    if (conversation && !story.conversations.has(conversation)) return false;
    if (
      sender &&
      (!story.characters.has(sender) ||
        (conversation &&
          !story.conversations
            .get(conversation)
            ?.participantIds.includes(sender)))
    )
      return false;
    if (asset && !story.assets.has(asset)) return false;
    if (
      variable &&
      !story.variables.some(
        (v) =>
          v.id === variable &&
          v.scope === o.scope &&
          (v.scope === "global" || v.ownerId === o.ownerId),
      )
    )
      return false;
    const chapter = filled("chapterId"),
      scene = filled("sceneId"),
      block = filled("blockId");
    if (chapter && scene && story.sceneChapters.get(scene) !== chapter)
      return false;
    if (
      chapter &&
      scene &&
      block &&
      !story.blocksByScene.get(scene)?.has(block)
    )
      return false;
    pending.push(...Object.values(o));
  }
  return true;
}
