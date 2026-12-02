import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { draftSchema } from "@/domains/stories/model/schema";
import { initialPatch } from "../helpers/draft-fixture.mjs";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";
import { activate } from "./activate";

test.beforeEach(() => assertHostedApplication());
test("links private and group conversations in a sequence and restores inherited senders", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(120000);
    stack.trackContext(context);
    const storyId = randomUUID(),
      email = `threads-${randomUUID()}@example.test`,
      password = `Threads-${randomUUID()}`;
    const created = await stack.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (created.error) throw created.error;
    const client = stack.client();
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    const patch = initialPatch("Les trois fils");
    if (!patch || typeof patch !== "object" || Array.isArray(patch))
      throw Error("Invalid draft fixture");
    patch.characters = {
      remove: [],
      upsert: [
        ["player", "Vous"],
        ["lea", "Léa"],
        ["ana", "Ana"],
      ].map(([id, displayName]) => ({
        id,
        displayName,
        biography: "",
        fictionalPhone: "",
        color: "#386b34",
      })),
    };
    patch.conversations = {
      remove: [],
      upsert: [
        {
          id: "lea-chat",
          title: "Léa en privé",
          kind: "private",
          participantIds: ["player", "lea"],
        },
        {
          id: "ana-chat",
          title: "Ana en privé",
          kind: "private",
          participantIds: ["player", "ana"],
        },
        {
          id: "group",
          title: "Le terminus",
          kind: "group",
          participantIds: ["player", "lea", "ana"],
        },
      ],
    };
    const saved = await client.rpc("save_story_draft", {
      p_story_id: storyId,
      p_command_id: randomUUID(),
      p_expected_revision: 0,
      p_patch: patch,
      p_create: true,
    });
    if (saved.error) throw saved.error;
    await page.goto("/fr/sign-in");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await activate(
      page.getByRole("button", { name: "Se connecter", exact: true }),
    );
    await expect(page).toHaveURL(/\/fr\/account$/);
    await page.goto(`/fr/stories/${storyId}/studio/scene`);
    const sequence = page.getByRole("button", {
      name: "Séquence",
      exact: true,
    });
    await activate(sequence);
    async function add(type: string) {
      if (
        !(await page.locator(".studio-left .library-block").first().isVisible())
      )
        await activate(page.locator(".studio-add-button"));
      const tile = page
        .locator(".library-block")
        .filter({ has: page.getByText(type, { exact: true }) });
      if (test.info().project.use.isMobile) await activate(tile);
      else await tile.dblclick();
    }
    const fields = page.locator(".sequence-inline-editor .studio-block-editor");
    const conversation = fields.getByLabel("Conversation", { exact: true }),
      sender = fields.getByLabel("Expéditeur", { exact: true });
    const threads = [
      {
        id: "lea-chat",
        title: "Léa en privé",
        members: ["lea", "player"],
        from: "lea",
        text: "Tu es là ?",
      },
      {
        id: "ana-chat",
        title: "Ana en privé",
        members: ["ana", "player"],
        from: "ana",
        text: "Je vais créer un groupe.",
      },
      {
        id: "group",
        title: "Le terminus",
        members: ["ana", "lea", "player"],
        from: "lea",
        text: "On est tous là.",
      },
    ];
    for (const thread of threads) {
      await add("Début de conversation");
      await conversation.selectOption(thread.id);
      await add("Message texte");
      await expect(conversation.locator("option:checked")).toHaveText(
        "Fil connecté · " + thread.title,
      );
      await expect(sender.locator('option:not([value=""])')).toHaveCount(
        thread.members.length,
      );
      for (const id of thread.members)
        await expect(sender.locator(`option[value="${id}"]`)).toHaveCount(1);
      await sender.selectOption(thread.from);
      await fields
        .getByLabel("Texte du message", { exact: true })
        .fill(thread.text);
    }
    await expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
      "Enregistré en ligne",
      { timeout: 15000 },
    );
    await page.screenshot({
      path: test.info().outputPath("connected-conversation.png"),
    });
    const loaded = await client.rpc("load_story_draft", {
      p_story_id: storyId,
    });
    if (loaded.error) throw loaded.error;
    const graph = draftSchema.parse(loaded.data).chapters[0]!.scenes[0]!.graph;
    expect(graph.blocks).toHaveLength(6);
    expect(graph.edges).toHaveLength(5);
    for (const thread of threads) {
      expect(graph.blocks).toContainEqual(
        expect.objectContaining({
          type: "conversation.start",
          config: { conversationId: thread.id },
        }),
      );
      expect(graph.blocks).toContainEqual(
        expect.objectContaining({
          type: "message.text",
          config: { senderId: thread.from, text: thread.text },
        }),
      );
    }
    await page.reload();
    await activate(sequence);
    const steps = page.locator(".sequence-card-select");
    await expect(steps).toHaveCount(6);
    for (const thread of threads) {
      await activate(steps.filter({ hasText: thread.text }));
      await expect(conversation.locator("option:checked")).toHaveText(
        "Fil connecté · " + thread.title,
      );
      await expect(sender).toHaveValue(thread.from);
    }
    // Changing an opening keeps the authored text and asks for a valid new sender.
    await activate(
      page.locator(".sequence-card").first().locator(".sequence-card-select"),
    );
    await conversation.selectOption("ana-chat");
    await activate(steps.filter({ hasText: "Tu es là ?" }));
    await expect(
      fields.getByLabel("Texte du message", { exact: true }),
    ).toHaveValue("Tu es là ?");
    await expect(sender).toHaveValue("");
    await expect(
      sender.getByRole("option", { name: "Léa", exact: true }),
    ).toHaveCount(0);
    await sender.selectOption("ana");
    await expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
      "Enregistré en ligne",
      { timeout: 15000 },
    );
  }));
