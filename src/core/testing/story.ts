import type { z } from "zod";
import type { storySchema } from "../story/schema";

export const TEST_STORY_ID = "00000000-0000-4000-8000-000000000001";
export const TEST_RELEASE_ID = "00000000-0000-4000-8000-000000000002";
export const TEST_RUN_ID = "00000000-0000-4000-8000-000000000003";

// Test-only original content. Never imported by the application or a production module.
export function linearStory(): z.infer<typeof storySchema> {
  return {
    formatVersion: "1.0.0",
    storyId: TEST_STORY_ID,
    draftRevision: 1,
    metadata: {
      title: "Signal de nuit",
      synopsis: "Une fiction de recette.",
      description: "Contenu de test original.",
      language: "fr-FR",
      genres: [],
      tags: [],
      ageRating: "unrated",
      contentWarnings: [],
    },
    settings: {
      playerCharacterId: "player",
      enabledApps: ["messages", "contacts", "notifications", "settings"],
      themeId: "default",
      defaultPacing: "standard",
    },
    characters: [
      { id: "player", displayName: "Vous" },
      { id: "lea", displayName: "Léa" },
    ],
    conversations: [
      {
        id: "lea-chat",
        title: "Léa",
        kind: "private",
        participantIds: ["player", "lea"],
      },
    ],
    variables: [],
    assets: [],
    entryPoint: {
      chapterId: "chapter-1",
      sceneId: "station",
      blockId: "arrival",
    },
    chapters: [
      {
        id: "chapter-1",
        title: "La station",
        order: 0,
        scenes: [
          {
            id: "station",
            title: "Le signal",
            graph: {
              sceneId: "station",
              entryBlockId: "arrival",
              blocks: [
                {
                  id: "arrival",
                  type: "message.text",
                  version: 1,
                  config: {
                    conversationId: "lea-chat",
                    senderId: "lea",
                    text: "Tu es encore là ?",
                  },
                },
                {
                  id: "silence",
                  type: "delay",
                  version: 1,
                  config: { durationMs: 1200, mode: "elapsed" },
                },
                {
                  id: "last-message",
                  type: "message.text",
                  version: 1,
                  config: {
                    conversationId: "lea-chat",
                    senderId: "lea",
                    text: "J’ai trouvé quelque chose.",
                  },
                },
                {
                  id: "ending",
                  type: "story.end",
                  version: 1,
                  config: { endingId: "first-signal" },
                },
              ],
              edges: [
                {
                  id: "e1",
                  fromBlockId: "arrival",
                  fromPortId: "next",
                  toBlockId: "silence",
                },
                {
                  id: "e2",
                  fromBlockId: "silence",
                  fromPortId: "next",
                  toBlockId: "last-message",
                },
                {
                  id: "e3",
                  fromBlockId: "last-message",
                  fromPortId: "next",
                  toBlockId: "ending",
                },
              ],
            },
          },
        ],
      },
    ],
  };
}
