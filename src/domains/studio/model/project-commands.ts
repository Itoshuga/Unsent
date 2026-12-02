import type { DraftCommand } from "@/domains/stories/model/schema";

const types = [
  "chapter.create",
  "chapter.rename",
  "chapter.place",
  "chapter.delete",
  "scene.create",
  "scene.update",
  "scene.place",
  "scene.delete",
  "character.save",
  "character.delete",
  "conversation.save",
  "conversation.delete",
] as const satisfies readonly DraftCommand["type"][];

export type StudioProjectCommand = Extract<
  DraftCommand,
  { type: (typeof types)[number] }
>;
export function isStudioProjectCommand(
  command: DraftCommand,
): command is StudioProjectCommand {
  return types.some((type) => type === command.type);
}
