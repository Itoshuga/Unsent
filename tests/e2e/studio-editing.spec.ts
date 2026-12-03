import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { activate, check } from "./activate";
import { checkStudioLayout } from "./studio-layout-checks";
import { checkStudioOutline } from "./studio-outline-checks";
import { checkStudioResourceShortcuts } from "./studio-resource-checks";
import { checkStudioContextMenus } from "./studio-context-checks";
import { initialPatch } from "../helpers/draft-fixture.mjs";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";
test.beforeEach(() => assertHostedApplication());
test("creates blocks immediately, creates conversations in place, keeps sender selection stable and saves account editing preferences", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(180000);
    stack.trackContext(context);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const email = `studio-edit-${randomUUID()}@example.test`,
      password = `Studio-${randomUUID()}`,
      storyId = randomUUID();
    const created = await stack.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: "Créatrice" },
    });
    if (created.error) throw created.error;
    const client = stack.client();
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    const saved = await client.rpc("save_story_draft", {
      p_story_id: storyId,
      p_command_id: randomUUID(),
      p_expected_revision: 0,
      p_patch: initialPatch("Le fil du Studio"),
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
    await activate(
      page
        .getByRole("main")
        .getByRole("link", { name: "Mes histoires", exact: true }),
    );
    await activate(
      page.getByRole("link", { name: "Ouvrir Le fil du Studio", exact: true }),
    );
    await activate(page.locator(".project-heading-actions .is-primary"));
    await expect(page).toHaveURL(/\/studio\//);
    const studioURL = page.url();
    await activate(page.getByRole("button", { name: "Séquence", exact: true }));
    async function add(name: string) {
      if (
        !(await page.locator(".studio-left .library-block").first().isVisible())
      )
        await activate(page.locator(".studio-add-button"));
      const item = page
        .locator(".library-block")
        .filter({ has: page.getByText(name, { exact: true }) });
      if (test.info().project.use.isMobile) await activate(item);
      else await item.dblclick();
    }
    const online = () =>
      expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
        "Enregistré en ligne",
        { timeout: 15000 },
      );
    await add("Message texte");
    await expect(page.locator(".sequence-card")).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: "Insérer le bloc", exact: true }),
    ).toHaveCount(0);
    let fields = page.locator(".sequence-inline-editor .studio-block-editor");
    await expect(
      fields.getByLabel("Conversation", { exact: true }),
    ).toBeDisabled();
    await fields
      .getByLabel("Texte du message", { exact: true })
      .fill("Un texte conservé pendant la création de la conversation.");
    await activate(
      fields.getByRole("button", {
        name: "Nouvelle conversation",
        exact: true,
      }),
    );
    const resources = page.getByRole("dialog", {
      name: "Nouvelle conversation",
      exact: true,
    });
    await resources.getByLabel("Titre", { exact: true }).fill("Emma et vous");
    await activate(
      resources.getByRole("button", {
        name: "Nouveau personnage",
        exact: true,
      }),
    );
    const person = page.getByRole("dialog", {
      name: "Nouveau personnage",
      exact: true,
    });
    if (test.info().project.name === "chromium") {
      let interrupted = false;
      await page.route("**/studio/*/resources", async (route) => {
        if (!interrupted && route.request().method() === "POST") {
          interrupted = true;
          const response = await route.fetch();
          expect(response.ok()).toBe(true);
          await route.abort("failed");
        } else await route.continue();
      });
    }
    await person.getByLabel("Nom d’affichage", { exact: true }).fill("Emma");
    await activate(
      person.getByRole("button", {
        name: "Ajouter le personnage",
        exact: true,
      }),
    );
    if (test.info().project.name === "chromium") {
      await expect(person.getByRole("alert")).toBeVisible();
      await expect(
        person.getByLabel("Nom d’affichage", { exact: true }),
      ).toHaveValue("Emma");
      await activate(
        person.getByRole("button", {
          name: "Ajouter le personnage",
          exact: true,
        }),
      );
    }
    await expect(person).not.toBeVisible();
    await expect(resources.getByLabel("Titre", { exact: true })).toHaveValue(
      "Emma et vous",
    );
    await expect(
      resources.getByRole("checkbox", { name: "Emma", exact: true }),
    ).toBeChecked();
    await activate(
      resources.getByRole("button", {
        name: "Ajouter la conversation",
        exact: true,
      }),
    );
    await expect(resources).not.toBeVisible();
    await expect(
      fields.getByLabel("Texte du message", { exact: true }),
    ).toHaveValue("Un texte conservé pendant la création de la conversation.");
    await fields
      .getByLabel("Conversation", { exact: true })
      .selectOption({ label: "Emma et vous" });
    await fields.getByLabel("Expéditeur", { exact: true }).focus();
    await fields
      .getByLabel("Expéditeur", { exact: true })
      .selectOption({ label: "Vous" });
    await expect(
      fields.getByLabel("Expéditeur", { exact: true }),
    ).toBeFocused();
    await fields
      .getByLabel("Expéditeur", { exact: true })
      .selectOption({ label: "Emma" });
    await fields
      .getByLabel("Texte du message", { exact: true })
      .pressSequentially(" Elle répond.");
    await checkStudioResourceShortcuts(page, fields);
    await online();
    await page.screenshot({
      path: test.info().outputPath("studio-message-inline.png"),
    });
    let loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    if (loaded.error) throw loaded.error;
    expect(
      loaded.data.characters.filter(
        (c: { displayName: string }) => c.displayName === "Emma",
      ),
    ).toHaveLength(1);
    const origin = new URL(studioURL).origin;
    const denied = await page.request.post(studioURL + "/resources", {
      headers: { Origin: origin },
      data: {
        commandId: randomUUID(),
        expectedRevision: loaded.data.revision,
        fingerprint: "a".repeat(64),
        documentFingerprint: "b".repeat(64),
        command: { type: "chapter.duplicate", id: "chapter", title: "Copie" },
      },
    });
    expect(denied.status()).toBe(400);
    expect(
      (await client.rpc("load_story_draft", { p_story_id: storyId })).data
        .revision,
    ).toBe(loaded.data.revision);
    expect(
      (
        await page.request.post(studioURL + "/resources", {
          headers: { Origin: "https://bad.example.test" },
          data: {},
        })
      ).status(),
    ).toBe(403);
    const anonymous = await context.browser()!.newContext();
    try {
      expect(
        (
          await anonymous.request.post(studioURL + "/resources", {
            headers: { Origin: origin },
            data: {},
          })
        ).status(),
      ).toBe(401);
    } finally {
      await anonymous.close();
    }
    const message = loaded.data.chapters[0].scenes[0].graph.blocks[0];
    expect(message.draft).toBeUndefined();
    expect(message.config.text).toBe(
      "Un texte conservé pendant la création de la conversation. Elle répond.",
    );
    expect(
      loaded.data.characters.find(
        (c: { id: string }) => c.id === message.config.senderId,
      ).displayName,
    ).toBe("Emma");
    await add("Attente");
    await expect(page.locator(".sequence-card")).toHaveCount(2);
    fields = page.locator(".sequence-inline-editor .studio-block-editor");
    await fields.getByLabel("Durée (secondes)", { exact: true }).fill("1.25");
    await online();
    await page.screenshot({
      path: test.info().outputPath("studio-inline-sequence.png"),
      fullPage: true,
    });
    await activate(
      page
        .locator(".sequence-inline-editor")
        .getByRole("button", { name: "Fermer", exact: true }),
    );
    // Open the side inspector independently of the account's inline preference.
    await activate(
      page.getByRole("button", { name: "Ouvrir l’inspecteur", exact: true }),
    );
    const sidebar = page.locator(".studio-right");
    await sidebar.getByLabel("Bloc à modifier").selectOption(message.id);
    await expect(sidebar.getByLabel("Expéditeur", { exact: true })).toHaveValue(
      message.config.senderId,
    );
    await activate(
      sidebar.getByRole("button", { name: "Connexions", exact: true }),
    );
    await expect(sidebar.locator(".studio-connected")).toContainText("Attente");
    await activate(
      sidebar.getByRole("button", { name: "Fermer", exact: true }),
    );
    await activate(page.locator(".studio-preferences-menu summary"));
    await page
      .getByLabel("Configurer les blocs", { exact: true })
      .selectOption("sidebar");
    await expect(
      page.getByLabel("Configurer les blocs", { exact: true }),
    ).toBeEnabled();
    await expect(
      page.getByLabel("Configurer les blocs", { exact: true }),
    ).toHaveValue("sidebar");
    await activate(page.locator(".studio-preferences-menu summary"));
    await activate(page.locator(".sequence-card-select").first());
    await expect(
      page.locator(".studio-right").getByLabel("Expéditeur", { exact: true }),
    ).toHaveValue(message.config.senderId);
    await page
      .locator(".studio-right")
      .getByLabel("Texte du message", { exact: true })
      .fill("Modifié depuis le panneau latéral.");
    await online();
    await page.screenshot({
      path: test.info().outputPath("studio-sidebar.png"),
    });
    await activate(
      page
        .locator(".studio-right")
        .getByRole("button", { name: "Fermer", exact: true }),
    );
    await activate(page.locator(".studio-preferences-menu summary"));
    await page
      .getByLabel("Configurer les blocs", { exact: true })
      .selectOption("dialog");
    await expect(
      page.getByLabel("Configurer les blocs", { exact: true }),
    ).toBeEnabled();
    const window = page.getByRole("dialog", {
      name: "Configuration du bloc",
      exact: true,
    });
    await expect(window).toBeVisible();
    await window
      .getByLabel("Texte du message", { exact: true })
      .fill("Modifié depuis la fenêtre dédiée.");
    await online();
    await page.screenshot({
      path: test.info().outputPath("studio-dialog.png"),
    });
    // Insert between connected steps directly from a modal inspector.
    await activate(
      window.getByRole("button", { name: "Connexions", exact: true }),
    );
    await activate(
      window.getByRole("button", { name: "Insérer après", exact: true }),
    );
    await expect(window).not.toBeVisible();
    await expect(page.locator(".studio-insert-target")).toContainText(
      "Message texte",
    );
    await add("Attente");
    await expect(
      window.getByLabel("Durée (secondes)", { exact: true }),
    ).toBeVisible();
    await online();
    await activate(window.getByRole("button", { name: "Fermer", exact: true }));
    await activate(
      page.getByRole("button", { name: "Annuler l’action", exact: true }),
    );
    await online();
    await page.goto("/fr/account");
    await activate(
      page
        .getByRole("main")
        .getByRole("link", { name: "Préférences du Studio" }),
    );
    await expect(page).toHaveURL(/\/fr\/preferences#studio-preferences$/);
    const account = page.locator("#studio-preferences");
    await expect(
      account.getByLabel("Fenêtre dédiée", { exact: false }),
    ).toBeChecked();
    await check(account.getByRole("radio", { name: /Dans le bloc/ }));
    await activate(
      account.getByRole("button", {
        name: "Enregistrer mes préférences Studio",
        exact: true,
      }),
    );
    await expect(account.getByRole("status")).toContainText("enregistrées");
    await account.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: test.info().outputPath("studio-account-preferences.png"),
    });
    const user = await client.auth.getUser();
    expect(user.data.user?.user_metadata.studio_editor_placement).toBe(
      "inline",
    );
    expect(user.data.user?.user_metadata.display_name).toBe("Créatrice");
    await page.goto(studioURL);
    await activate(page.getByRole("button", { name: "Séquence", exact: true }));
    await activate(page.locator(".sequence-card-select").first());
    await expect(
      page
        .locator(".sequence-inline-editor")
        .getByLabel("Texte du message", { exact: true }),
    ).toHaveValue("Modifié depuis la fenêtre dédiée.");
    await expect(page.locator(".studio-right")).toHaveCount(0);
    loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    expect(loaded.data.chapters[0].scenes[0].graph.blocks).toHaveLength(2);
    if (test.info().project.name === "chromium")
      await checkStudioLayout(page, studioURL);
    await checkStudioOutline(page, studioURL);
    expect(errors).toEqual([]);
  }));

test("drops blocks onto the canvas and before a sequence entry, preserves their positions and groups property undo", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.skip(
      !!test.info().project.use.isMobile,
      "Native desktop drag is complemented by tap creation in the mobile editing journey.",
    );
    test.setTimeout(120000);
    stack.trackContext(context);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const email = `studio-drag-${randomUUID()}@example.test`,
      password = `Drag-${randomUUID()}`,
      storyId = randomUUID();
    const created = await stack.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (created.error) throw created.error;
    const client = stack.client();
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    const saved = await client.rpc("save_story_draft", {
      p_story_id: storyId,
      p_command_id: randomUUID(),
      p_expected_revision: 0,
      p_patch: initialPatch("Les gestes du Studio"),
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
    await activate(
      page
        .getByRole("main")
        .getByRole("link", { name: "Mes histoires", exact: true }),
    );
    await activate(
      page.getByRole("link", {
        name: "Ouvrir Les gestes du Studio",
        exact: true,
      }),
    );
    await activate(page.locator(".project-heading-actions .is-primary"));
    await expect(page).toHaveURL(/\/studio\//);
    await activate(page.getByRole("button", { name: "Canvas", exact: true }));
    const online = () =>
      expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
        "Enregistré en ligne",
        { timeout: 15000 },
      );
    const delay = page
      .locator(".library-block")
      .filter({ has: page.getByText("Attente", { exact: true }) });
    const canvas = page.locator(".studio-flow");
    await expect(canvas).toBeVisible();
    await delay.dragTo(canvas, { targetPosition: { x: 420, y: 220 } });
    await expect(page.locator(".react-flow__node")).toHaveCount(1);
    const fields = page.locator(
      '.narrative-node[data-editing="true"] .studio-block-editor',
    );
    await expect(
      fields.getByLabel("Durée (secondes)", { exact: true }),
    ).toBeVisible();
    const duration = fields.getByLabel("Durée (secondes)", { exact: true });
    await duration.fill("1.234");
    await online();
    await activate(
      page.getByRole("button", { name: "Annuler l’action", exact: true }),
    );
    await expect(duration).toHaveValue("1");
    await activate(page.getByRole("button", { name: "Rétablir", exact: true }));
    await expect(duration).toHaveValue("1.234");
    await online();
    let loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    if (loaded.error) throw loaded.error;
    const block = loaded.data.chapters[0].scenes[0].graph.blocks[0],
      sceneId = loaded.data.chapters[0].scenes[0].id;
    const beforeLayout = await client.rpc("load_studio_scene", {
      p_story_id: storyId,
      p_scene_id: sceneId,
    });
    if (beforeLayout.error) throw beforeLayout.error;
    const oldPoint = beforeLayout.data.layout.nodes.find(
      (n: { id: string }) => n.id === block.id,
    );
    const header = page.locator(".studio-node-drag").first();
    const box = await header.boundingBox();
    if (!box) throw Error("Node header missing");
    await page.mouse.move(box.x + 80, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 140, box.y + 100, { steps: 10 });
    await page.mouse.up();
    await online();
    const moved = await client.rpc("load_studio_scene", {
      p_story_id: storyId,
      p_scene_id: sceneId,
    });
    if (moved.error) throw moved.error;
    const newPoint = moved.data.layout.nodes.find(
      (n: { id: string }) => n.id === block.id,
    );
    expect(
      Math.abs(newPoint.x - oldPoint.x) + Math.abs(newPoint.y - oldPoint.y),
    ).toBeGreaterThan(40);
    await delay.dragTo(canvas, { targetPosition: { x: 40, y: 30 } });
    await expect(page.locator(".react-flow__node")).toHaveCount(2);
    await online();
    const two = await client.rpc("load_story_draft", { p_story_id: storyId });
    const second = two.data.chapters[0].scenes[0].graph.blocks.find(
      (b: { id: string }) => b.id !== block.id,
    );
    const output = page.locator(
      `.react-flow__node[data-id="${block.id}"] .react-flow__handle.source`,
    );
    const input = page.locator(
      `.react-flow__node[data-id="${second.id}"] .react-flow__handle.target`,
    );
    await output.dragTo(input);
    await online();
    const connected = await client.rpc("load_story_draft", {
      p_story_id: storyId,
    });
    expect(connected.data.chapters[0].scenes[0].graph.edges).toEqual([
      expect.objectContaining({
        fromBlockId: block.id,
        toBlockId: second.id,
        fromPortId: "next",
      }),
    ]);
    const firstNode = page.locator(`.react-flow__node[data-id="${block.id}"]`);
    const secondNode = page.locator(
      `.react-flow__node[data-id="${second.id}"]`,
    );
    await firstNode
      .locator(".studio-node-drag")
      .click({ modifiers: ["Shift"] });
    await expect(canvas.locator(".react-flow__node.selected")).toHaveCount(2);
    await firstNode
      .locator(".studio-node-drag")
      .click({ modifiers: ["Shift"] });
    await expect(canvas.locator(".react-flow__node.selected")).toHaveCount(1);
    await expect(secondNode).toHaveClass(/selected/);

    const dock = canvas.locator(".canvas-tools");
    const zoom = dock.getByRole("button", { name: "Rétablir le zoom à 100 %" });
    await zoom.click();
    await expect(zoom).toHaveText("100 %");
    await dock.getByRole("button", { name: "Agrandir", exact: true }).click();
    await expect(zoom).toHaveText("120 %");
    await dock
      .getByRole("button", { name: "Déplacer le canvas", exact: true })
      .click();
    const viewport = canvas.locator(".react-flow__viewport");
    const transform = await viewport.evaluate(
      (el) => getComputedStyle(el).transform,
    );
    const canvasBounds = await canvas.boundingBox();
    if (!canvasBounds) throw Error("Canvas is not visible");
    const panX = canvasBounds.x + canvasBounds.width / 2;
    const panY = canvasBounds.y + 22;
    await page.mouse.move(panX, panY);
    await page.mouse.down();
    await page.mouse.move(panX + 54, panY + 36, { steps: 6 });
    await page.mouse.up();
    await expect
      .poll(() => viewport.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(transform);
    await dock
      .getByRole("button", { name: "Sélectionner les blocs", exact: true })
      .click();
    await dock.getByRole("button", { name: "Recentrer", exact: true }).click();
    await secondNode.focus();
    await page.keyboard.press("Enter");
    await expect(
      secondNode.getByLabel("Durée (secondes)", { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("studio-inline-canvas.png"),
      fullPage: true,
    });
    await activate(page.getByRole("button", { name: "Séquence", exact: true }));
    await expect(page.locator(".sequence-card")).toHaveCount(2);
    await delay.dragTo(
      page.locator(".sequence-card-body > .sequence-drop-zone").first(),
    );
    await expect(page.locator(".sequence-card")).toHaveCount(3);
    await online();
    loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    const graph = loaded.data.chapters[0].scenes[0].graph;
    expect(graph.entryBlockId).not.toBe(block.id);
    expect(graph.edges).toHaveLength(2);
    expect(graph.edges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fromBlockId: graph.entryBlockId,
          toBlockId: block.id,
          fromPortId: "next",
        }),
      ]),
    );
    await page.reload();
    await activate(page.getByRole("button", { name: "Séquence", exact: true }));
    await expect(page.locator(".sequence-card")).toHaveCount(3);
    await activate(
      page
        .locator(".studio-left .library-block")
        .filter({ has: page.getByText("Message texte", { exact: true }) }),
    );
    await expect(page.locator(".sequence-card")).toHaveCount(3);
    await page
      .locator(".studio-left .library-block")
      .filter({ has: page.getByText("Message texte", { exact: true }) })
      .focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".sequence-card")).toHaveCount(4);
    await online();
    loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    expect(
      loaded.data.chapters[0].scenes[0].graph.blocks.filter(
        (b: { draft?: boolean }) => b.draft,
      ),
    ).toHaveLength(1);
    const blocked = await page.request.get(
      page.url().split("/studio/")[0] +
        "/player-source?" +
        new URLSearchParams({
          scope: "scene",
          revision: String(loaded.data.revision),
          chapterId: "chapter",
          sceneId,
          blockId: "",
        }),
    );
    expect(
      (await blocked.json()).diagnostics.some(
        (d: { code: string }) => d.code === "studio.block_incomplete",
      ),
    ).toBe(true);
    await checkStudioContextMenus(page);
    expect(errors).toEqual([]);
  }));
