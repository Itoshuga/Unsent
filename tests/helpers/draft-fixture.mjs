export function initialPatch(title = "Private draft") {
  return {
    metadata: {
      title,
      synopsis: "",
      description: "",
      language: "fr",
      genres: [],
      tags: [],
      ageRating: "unrated",
      contentWarnings: [],
    },
    settings: {
      playerCharacterId: "player",
      enabledApps: ["messages"],
      themeId: "default",
      defaultPacing: "standard",
    },
    entrySceneId: "scene",
    chapters: {
      remove: [],
      upsert: [{ id: "chapter", title: "Chapitre", position: 0 }],
    },
    scenes: {
      remove: [],
      upsert: [
        {
          id: "scene",
          chapterId: "chapter",
          title: "Scène",
          position: 0,
          graph: {
            sceneId: "scene",
            entryBlockId: null,
            blocks: [],
            edges: [],
          },
        },
      ],
    },
    characters: {
      remove: [],
      upsert: [
        {
          id: "player",
          displayName: "Vous",
          biography: "",
          fictionalPhone: "",
          color: "#386b34",
        },
      ],
    },
    conversations: { remove: [], upsert: [] },
    variables: { remove: [], upsert: [] },
  };
}
