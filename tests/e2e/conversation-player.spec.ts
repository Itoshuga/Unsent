import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createDraft } from "@/domains/stories/model/create";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";
import { initialPatch } from "@/domains/stories/model/patch";
import type { DraftScene } from "@/domains/stories/model/schema";
import { activate } from "./activate";

test.beforeEach(() => assertHostedApplication());
test("keeps both private histories and reveals the group only after the invitation", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(120000);
    stack.trackContext(context);
    const credentials = {
      email: `threads-${randomUUID()}@example.test`,
      password: `Tests-${randomUUID()}`,
    };
    const author = await stack.createUser({
      ...credentials,
      email_confirm: true,
    });
    if (author.error) throw author.error;
    const client = stack.client();
    const login = await client.auth.signInWithPassword(credentials);
    if (login.error) throw login.error;
    const id = randomUUID();
    const draft = createDraft(
      {
        storyId: id,
        title: "Trois fils",
        language: "fr",
        playerName: "Vous",
        chapterTitle: "Chapitre",
        sceneTitle: "Scène",
      },
      randomUUID,
    );
    if (!draft.ok) throw new Error("Unable to create the test story");
    const patch = initialPatch(draft.value);
    const playerId = draft.value.settings.playerCharacterId;
    for (const [person, name] of [
      ["x", "Axel"],
      ["y", "Yuna"],
      ["z", "Zoé"],
    ] as const) {
      patch.characters.upsert.push({
        id: person,
        displayName: name,
        biography: "",
        fictionalPhone: "",
        color: "#386b34",
      });
    }
    patch.conversations.upsert.push(
      {
        id: "direct-x",
        kind: "private",
        title: "Fil Axel",
        participantIds: [playerId, "x"],
      },
      {
        id: "direct-y",
        kind: "private",
        title: "Fil Yuna",
        participantIds: [playerId, "y"],
      },
      {
        id: "group",
        kind: "group",
        title: "Le trio",
        participantIds: ["x", "y", "z"],
      },
    );
    const blocks: DraftScene["graph"]["blocks"] = [];
    function add(
      id: string,
      type: string,
      config: DraftScene["graph"]["blocks"][number]["config"],
    ) {
      blocks.push({ id, type, version: 1, config });
    }
    add("open-x", "conversation.start", { conversationId: "direct-x" });
    for (let n = 1; n <= 12; n++)
      add("x-" + n, "message.text", {
        senderId: "x",
        text: `Message d’Axel ${n}`,
      });
    add("open-y", "conversation.start", { conversationId: "direct-y" });
    add("invite", "message.text", {
      senderId: "y",
      text: "Je vais créer un groupe.",
    });
    add("wait", "choice", {
      options: [{ id: "yes", text: "D’accord, vas-y." }],
    });
    add("open-group", "conversation.start", { conversationId: "group" });
    add("group-message", "message.text", {
      senderId: "z",
      text: "Vous êtes là tous les deux ?",
    });
    add("end", "story.end", { endingId: "ensemble" });
    patch.scenes.upsert[0]!.graph = {
      sceneId: patch.scenes.upsert[0]!.id,
      entryBlockId: "open-x",
      blocks,
      edges: blocks.slice(0, -1).map((b, i) => ({
        id: "e-" + i,
        fromBlockId: b.id,
        fromPortId: b.type === "choice" ? "yes" : "next",
        toBlockId: blocks[i + 1]!.id,
      })),
    };
    const saved = await client.rpc("save_story_draft", {
      p_story_id: id,
      p_command_id: randomUUID(),
      p_expected_revision: 0,
      p_patch: patch,
      p_create: true,
    });
    if (saved.error) throw saved.error;
    await page.goto("/fr/sign-in");
    await page.getByLabel("Adresse e-mail").fill(credentials.email);
    await page
      .getByLabel("Mot de passe", { exact: true })
      .fill(credentials.password);
    await activate(
      page.getByRole("button", { name: "Se connecter", exact: true }),
    );
    await expect(page).toHaveURL(/\/fr\/account$/);
    await page.goto(`/fr/stories/${id}/player`);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await activate(button("Commencer"));
    await activate(
      page.locator(".phone-app-grid").getByRole("button", { name: /Messages/ }),
    );
    const thread = (name: string) =>
      page
        .locator(".phone-list")
        .getByRole("button", { name: new RegExp(name) });
    await expect(thread("Fil Yuna")).toBeVisible({ timeout: 20000 });
    await expect(thread("Le trio")).toHaveCount(0);
    await activate(thread("Fil Axel"));
    const history = page.locator(".phone-message-history");
    await expect(history.locator(".phone-message")).toHaveCount(12);
    await activate(button("Retour"));
    await activate(thread("Fil Yuna"));
    await expect(history).toContainText("Je vais créer un groupe.");
    await activate(button("D’accord, vas-y."));
    await expect(page.locator(".phone-state")).toContainText(
      "Fin de cette histoire",
    );
    await expect(history).not.toContainText("Vous êtes là tous les deux ?");
    await activate(button("Retour"));
    await activate(thread("Le trio"));
    await expect(history).toContainText("Zoé");
    await expect(history.locator(".phone-message")).toHaveCount(1);
    await page.reload();
    await activate(button("Reprendre la session locale"));
    await expect(history).toContainText("Vous êtes là tous les deux ?");
    await activate(button("Retour"));
    await expect(page.locator(".phone-list").getByRole("button")).toHaveCount(
      3,
    );
    await activate(thread("Fil Axel"));
    await expect(history.locator(".phone-message")).toHaveCount(12);
  }));
