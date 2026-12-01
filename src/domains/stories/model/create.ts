import { validateDraft } from "./validation";
import type { Draft, IdFactory } from "./schema";
import type { Result } from "@/core/shared/diagnostics";

export function createDraft(
  input: {
    storyId: string;
    title: string;
    language: string;
    playerName: string;
    chapterTitle: string;
    sceneTitle: string;
  },
  id: IdFactory,
): Result<Draft> {
  const playerId = id(),
    chapterId = id(),
    sceneId = id();
  return validateDraft({
    draftVersion: 1,
    storyId: input.storyId,
    revision: 0,
    metadata: {
      title: input.title,
      synopsis: "",
      description: "",
      language: input.language,
      genres: [],
      tags: [],
      ageRating: "unrated",
      contentWarnings: [],
    },
    settings: {
      playerCharacterId: playerId,
      enabledApps: ["messages", "contacts", "notifications", "settings"],
      themeId: "default",
      defaultPacing: "standard",
    },
    entrySceneId: sceneId,
    chapters: [
      {
        id: chapterId,
        title: input.chapterTitle,
        scenes: [
          {
            id: sceneId,
            title: input.sceneTitle,
            graph: { sceneId, entryBlockId: null, blocks: [], edges: [] },
          },
        ],
      },
    ],
    characters: [
      {
        id: playerId,
        displayName: input.playerName,
        biography: "",
        fictionalPhone: "",
        color: "#386b34",
      },
    ],
    conversations: [],
    variables: [],
    assets: [],
  });
}
