// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createDraft } from "@/domains/stories/model/create";
import { studioSceneFromDraft } from "../model/from-draft";
import { applyStudioCommand, type StudioCommand } from "../model/commands";
import type { SceneDocument } from "../model/schema";
import { SequenceEditor } from "./sequence";
import { QuickWriter } from "./writer";

afterEach(cleanup);

function fixture() {
  let seq = 0;
  const draft = createDraft(
    {
      storyId: "f856eff0-81d4-47b6-883e-29b49e847102",
      title: "Studio",
      language: "fr",
      playerName: "Vous",
      chapterTitle: "Chapitre",
      sceneTitle: "Scène",
    },
    () => `id-${++seq}`,
  );
  if (!draft.ok) throw Error("Cannot create draft");
  return studioSceneFromDraft(
    draft.value,
    draft.value.chapters[0]!.scenes[0]!.id,
  );
}

it("restores a missing sequence entry and reveals the selected step on a later page", async () => {
  const user = userEvent.setup(),
    source = fixture();
  const blocks = Array.from({ length: 51 }, (_, i) => ({
    id: `s${i}`,
    type: "delay",
    version: 1,
    config: { durationMs: 1000 + i, mode: "active" },
  }));
  const edges = blocks.slice(1).map((b, i) => ({
    id: `link${i}`,
    fromBlockId: blocks[i]!.id,
    fromPortId: "next",
    toBlockId: b.id,
  }));
  const initial: SceneDocument = {
    layout: source.layout,
    graph: { ...source.scene.graph, entryBlockId: null, blocks, edges },
  };
  const edit = vi.fn(),
    noop = vi.fn();
  function App() {
    const [document, setDocument] = useState(initial);
    const [selection, setSelection] = useState<string[]>([]);
    function command(command: StudioCommand) {
      const result = applyStudioCommand(document, command, source, () =>
        crypto.randomUUID(),
      );
      if (!result.ok) throw Error(result.diagnostics[0]?.code);
      setDocument(result.value);
    }
    return (
      <SequenceEditor
        document={document}
        source={source}
        locale="fr"
        selection={selection}
        trail={["deleted"]}
        onPath={noop}
        onSelect={(ids, show = true) => {
          setSelection(ids);
          edit(show);
        }}
        onCommand={command}
        onAdd={noop}
        onInsert={noop}
        onDrop={noop}
        editing={{
          activeId: null,
          onClose: noop,
          onChange: noop,
          onFocus: noop,
          onImagePending: noop,
          uploadImage: noop,
          importingImage: false,
          openResources: noop,
        }}
      />
    );
  }
  render(<App />);
  await user.selectOptions(
    screen.getByLabelText("Choisir le début de la scène"),
    "s0",
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(50);
  await user.click(screen.getByRole("button", { name: "Parcourir" }));
  await user.selectOptions(screen.getByLabelText("Tous les blocs"), "s50");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByText("1.05 s")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Organiser" }));
  await user.click(screen.getByRole("checkbox"));
  expect(edit).toHaveBeenLastCalledWith(false);
});

it("keeps a quick-writing draft and resolves the conversation and sender as resources arrive", async () => {
  const source = fixture(),
    user = userEvent.setup(),
    player = source.context.characters[0]!;
  const chat = {
    id: "chat",
    title: "Conversation",
    kind: "private" as const,
    participantIds: [player.id, "emma"],
  };
  const updated = {
    ...source,
    context: {
      ...source.context,
      characters: [player, { ...player, id: "emma", displayName: "Emma" }],
      conversations: [chat],
    },
  };
  const write = vi.fn(() => true),
    manage = vi.fn();
  const props = {
    document: { graph: source.scene.graph, layout: source.layout },
    locale: "fr" as const,
    selected: undefined,
    compact: true,
    onResources: manage,
    onWrite: write,
    onDirty: vi.fn(),
  };
  const view = render(<QuickWriter source={source} {...props} />);
  await user.click(screen.getByText("Rédaction rapide"));
  await user.click(
    screen.getByRole("button", {
      name: "Gérer les personnages et conversations",
    }),
  );
  expect(manage).toHaveBeenCalledOnce();
  view.rerender(<QuickWriter source={updated} {...props} />);
  await user.type(
    screen.getByLabelText("Texte du message"),
    "Rendez-vous ce soir.",
  );
  view.rerender(
    <QuickWriter
      source={{
        ...updated,
        context: {
          ...updated.context,
          conversations: [{ ...chat, title: "Le groupe" }],
        },
      }}
      {...props}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Ajouter le message" }));
  expect(write).toHaveBeenCalledWith(
    expect.objectContaining({
      text: "Rendez-vous ce soir.",
      senderId: "emma",
      conversationId: "chat",
    }),
  );
});
