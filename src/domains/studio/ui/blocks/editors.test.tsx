// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createDraft } from "@/domains/stories/model/create";
import { studioSceneFromDraft } from "../../model/from-draft";
import { applyStudioCommand } from "../../model/commands";
import type { StudioScene } from "../../model/schema";
import type { NarrativeBlock } from "@/core/story/schema";
import { Inspector } from "../inspector";
afterEach(cleanup);
function fixture(): StudioScene {
  let next = 0;
  const draft = createDraft(
    {
      storyId: "f856eff0-81d4-47b6-883e-29b49e847102",
      title: "World",
      language: "fr",
      playerName: "Player",
      chapterTitle: "Chapter",
      sceneTitle: "Scene",
    },
    () => `id-${++next}`,
  );
  if (!draft.ok) throw Error("fixture");
  const base = studioSceneFromDraft(
      draft.value,
      draft.value.chapters[0]!.scenes[0]!.id,
    ),
    player = base.context.characters[0]!;
  return {
    ...base,
    scene: {
      ...base.scene,
      graph: {
        sceneId: base.scene.id,
        entryBlockId: "target",
        blocks: [
          {
            id: "target",
            type: "story.end",
            version: 1,
            config: { endingId: "original" },
          },
        ],
        edges: [],
      },
    },
    context: {
      ...base.context,
      characters: [player, { ...player, id: "emma", displayName: "Emma" }],
      conversations: [
        {
          id: "chat",
          title: "Chat",
          kind: "private",
          participantIds: [player.id, "emma"],
        },
      ],
      assets: [
        {
          id: "53ce3c27-c993-42a3-89a9-c360f857c123",
          label: "Photo du quai",
          altText: "Le quai vide",
          rightsBasis: "original",
          source: "",
          mimeType: "image/webp",
          state: "ready",
          width: 320,
          height: 240,
          bytes: 1000,
        },
      ],
      variables: [
        {
          id: "trust",
          name: "Confiance",
          type: "integer",
          scope: "global",
          initialValue: 10,
        },
      ],
      chapters: base.context.chapters.map((c) => ({
        ...c,
        scenes: c.scenes.map((s) => ({ ...s, blockIds: ["target"] })),
      })),
    },
  };
}
it.each([
  "message.text",
  "message.image",
  "choice",
  "condition",
  "variable.set",
  "delay",
  "scene.transition",
  "story.end",
  "chapter.wait",
])(
  "edits %s through its real form into a valid shared scene document",
  async (type) => {
    const user = userEvent.setup(),
      source = fixture();
    let applied: NarrativeBlock | undefined;
    render(
      <Inspector
        locale="fr"
        source={source}
        document={{ graph: source.scene.graph, layout: source.layout }}
        block={undefined}
        creation={{ id: "created", type, position: { x: 0, y: 0 } }}
        onDirty={() => undefined}
        onCancel={() => undefined}
        onCommand={() => undefined}
        onInsert={() => undefined}
        onApply={(block) => {
          const result = applyStudioCommand(
            { graph: source.scene.graph, layout: source.layout },
            {
              type: "block.add",
              block,
              position: { id: block.id, x: 0, y: 0 },
            },
            source,
            () => "edge",
          );
          if (result.ok) applied = block;
          return result.ok;
        }}
      />,
    );
    if (type === "message.text")
      await user.type(
        screen.getByLabelText("Texte du message", { exact: true }),
        "Hello Emma",
      );
    if (type === "message.image")
      await user.selectOptions(
        screen.getByLabelText("Image privée", { exact: true }),
        "53ce3c27-c993-42a3-89a9-c360f857c123",
      );
    if (type === "choice") {
      await user.type(
        screen.getByLabelText("Réponse 1", { exact: true }),
        "Stay",
      );
      await user.type(
        screen.getByLabelText("Réponse 2", { exact: true }),
        "Leave",
      );
    }
    if (type === "condition") {
      const left = within(screen.getByRole("group", { name: "À gauche" })),
        right = within(screen.getByRole("group", { name: "À droite" }));
      await user.selectOptions(
        left.getByLabelText("Valeur", { exact: true }),
        "variable",
      );
      await user.selectOptions(
        left.getByLabelText("Variable", { exact: true }),
        "global:trust",
      );
      await user.selectOptions(
        right.getByLabelText("Type", { exact: true }),
        "integer",
      );
      await user.clear(right.getByLabelText("Valeur fixe", { exact: true }));
      await user.type(
        right.getByLabelText("Valeur fixe", { exact: true }),
        "5",
      );
      await user.selectOptions(
        screen.getByLabelText("Opérateur", { exact: true }),
        "gte",
      );
    }
    if (type === "variable.set") {
      const value = screen.getByLabelText("Valeur fixe", { exact: true });
      await user.clear(value);
      await user.type(value, "20");
    }
    if (type === "delay") {
      const duration = screen.getByLabelText("Durée (secondes)", {
        exact: true,
      });
      await user.clear(duration);
      await user.type(duration, "1.25");
    }
    if (type === "scene.transition") {
      await user.selectOptions(
        screen.getByLabelText("Chapitre", { exact: true }),
        source.chapterId,
      );
      await user.selectOptions(
        screen.getByLabelText("Scène", { exact: true }),
        source.scene.id,
      );
      await user.selectOptions(
        screen.getByLabelText("Bloc", { exact: true }),
        "target",
      );
    }
    if (type === "story.end") {
      const value = screen.getByLabelText("Identifiant de fin", {
        exact: true,
      });
      await user.clear(value);
      await user.type(value, "ending");
    }
    if (type === "chapter.wait") {
      const value = screen.getByLabelText("Identifiant de continuation", {
        exact: true,
      });
      await user.clear(value);
      await user.type(value, "next-part");
    }
    await user.click(screen.getByRole("button", { name: "Insérer le bloc" }));
    const result = (() => applied)();
    expect(result?.type).toBe(type);
    if (type === "condition")
      expect(result?.config).toMatchObject({
        expression: {
          op: "gte",
          left: { kind: "variable", scope: "global", variableId: "trust" },
          right: { kind: "literal", valueType: "integer", value: 5 },
        },
      });
    if (type === "delay")
      expect(result?.config).toEqual({ durationMs: 1250, mode: "active" });
  },
);
