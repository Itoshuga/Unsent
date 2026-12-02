// @vitest-environment jsdom
import { useState } from "react";
import { configureBlock } from "../../model/block-editing";
import { blockContribution } from "./registry";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createDraft } from "@/domains/stories/model/create";
import { studioSceneFromDraft } from "../../model/from-draft";
import { applyStudioCommand } from "../../model/commands";
import type { StudioScene } from "../../model/schema";
import type { DraftBlock as NarrativeBlock } from "@/domains/stories/model/schema";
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
  "conversation.start",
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
    function Harness() {
      const [document, setDocument] = useState(() => {
        const block = configureBlock(
          { id: "created", type, version: 1, config: {} },
          blockContribution(type)!.defaults(source),
          source,
          source.scene.graph,
        );
        const added = applyStudioCommand(
          { graph: source.scene.graph, layout: source.layout },
          { type: "block.add", block, position: { id: block.id, x: 0, y: 0 } },
          source,
          () => "edge",
        );
        if (!added.ok) throw Error("fixture");
        return added.value;
      });
      applied = document.graph.blocks.find((b) => b.id === "created");
      return (
        <Inspector
          locale="fr"
          source={source}
          document={document}
          block={applied}
          onCancel={() => undefined}
          onCommand={() => undefined}
          onInsert={() => undefined}
          editing={{
            activeId: "created",
            onClose: () => undefined,
            onFocus: () => undefined,
            onImagePending: () => undefined,
            uploadImage: async () => {
              throw Error("No upload expected");
            },
            importingImage: false,
            openResources: () => undefined,
            onChange: (id, value) => {
              const before = document.graph.blocks.find((b) => b.id === id)!;
              const result = applyStudioCommand(
                document,
                {
                  type: "block.update",
                  block: configureBlock(before, value, source, document.graph),
                },
                source,
                () => "edge",
              );
              expect(result.ok).toBe(true);
              if (result.ok) setDocument(result.value);
            },
          }}
        />
      );
    }
    render(<Harness />);
    if (type === "conversation.start") {
      const field = screen.getByLabelText("Conversation", { exact: true });
      await user.selectOptions(field, "");
      await user.selectOptions(field, "chat");
    }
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
    expect(
      screen.queryByRole("button", { name: "Insérer le bloc" }),
    ).toBeNull();
    const result = (() => applied)();
    expect(result?.type).toBe(type);
    expect(result?.draft).toBeUndefined();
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

it("keeps the sidebar picker focused when changing blocks and routes actions to the selected block", async () => {
  const user = userEvent.setup();
  const source = fixture();
  const graph = {
    ...source.scene.graph,
    blocks: [
      ...source.scene.graph.blocks,
      {
        id: "pause",
        type: "delay",
        version: 1,
        config: { durationMs: 2000, mode: "active" },
      },
    ],
  };
  const change = vi.fn();
  const command = vi.fn();
  function Harness() {
    const [selected, setSelected] = useState("target");
    return (
      <Inspector
        block={graph.blocks.find((block) => block.id === selected)}
        fieldsKey={selected}
        document={{ graph, layout: source.layout }}
        source={source}
        locale="fr"
        onSelectBlock={setSelected}
        onCommand={command}
        onInsert={vi.fn()}
        onCancel={vi.fn()}
        editing={{
          activeId: null,
          onChange: change,
          onFocus: vi.fn(),
          onClose: vi.fn(),
          onImagePending: vi.fn(),
          importingImage: false,
          uploadImage: vi.fn(),
          openResources: vi.fn(),
        }}
      />
    );
  }
  render(<Harness />);
  const picker = screen.getByRole("combobox", { name: "Bloc à modifier" });
  await user.selectOptions(picker, "pause");
  expect(document.activeElement).toBe(picker);
  expect(
    screen.getByRole("spinbutton", { name: "Durée (secondes)" }),
  ).toHaveProperty("value", "2");
  await user.click(screen.getByRole("button", { name: "Connexions" }));
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Destination · Suite" }),
    "target",
  );
  expect(command).toHaveBeenCalledWith({
    type: "connect",
    source: "pause",
    port: "next",
    target: "target",
  });
  await user.selectOptions(picker, "target");
  expect(document.activeElement).toBe(picker);
  expect(
    screen.queryByRole("combobox", { name: "Destination · Suite" }),
  ).toBeNull();
  await user.click(screen.getByRole("button", { name: "Propriétés" }));
  await user.clear(screen.getByRole("textbox", { name: "Identifiant de fin" }));
  expect(change).toHaveBeenCalledWith("target", { endingId: "" });
});

it("limits a linked message's sender to the open conversation and allows explicit routing", async () => {
  const base = fixture(),
    user = userEvent.setup(),
    player = base.context.characters[0]!;
  const source: StudioScene = {
    ...base,
    context: {
      ...base.context,
      characters: [
        ...base.context.characters,
        { ...player, id: "yan", displayName: "Yan" },
      ],
      conversations: [
        ...base.context.conversations,
        {
          id: "second",
          title: "Fil de Yan",
          kind: "private",
          participantIds: [player.id, "yan"],
        },
      ],
    },
    scene: {
      ...base.scene,
      graph: {
        ...base.scene.graph,
        entryBlockId: "start",
        blocks: [
          {
            id: "start",
            type: "conversation.start",
            version: 1,
            config: { conversationId: "second" },
          },
          {
            id: "message",
            type: "message.text",
            version: 1,
            config: { senderId: "yan", text: "Salut !" },
          },
        ],
        edges: [
          {
            id: "edge",
            fromBlockId: "start",
            fromPortId: "next",
            toBlockId: "message",
          },
        ],
      },
    },
  };
  const Editor = blockContribution("message.text")!.Editor;
  function Form() {
    const [config, setConfig] = useState<
      import("@/core/shared/json").JsonValue
    >({ senderId: "yan", text: "Salut !" });
    return (
      <Editor
        config={config}
        onChange={setConfig}
        source={source}
        locale="fr"
        blockId="message"
      />
    );
  }
  render(<Form />);
  const chat = screen.getByLabelText("Conversation", { exact: true });
  const sender = within(screen.getByLabelText("Expéditeur", { exact: true }));
  expect(sender.getByRole("option", { name: "Yan" })).toBeTruthy();
  expect(sender.queryByRole("option", { name: "Emma" })).toBeNull();
  const linked = within(chat).getByRole("option", {
    name: "Fil connecté · Fil de Yan",
  }) as HTMLOptionElement;
  expect(linked.selected).toBe(true);
  await user.selectOptions(chat, "chat");
  expect(sender.getByRole("option", { name: "Emma" })).toHaveProperty(
    "selected",
    true,
  );
  expect(sender.queryByRole("option", { name: "Yan" })).toBeNull();
  await user.selectOptions(chat, linked);
  expect(sender.getByRole("option", { name: "Yan" })).toHaveProperty(
    "selected",
    true,
  );
});
