import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { expect, test } from "@playwright/test";
import { activate, check } from "./activate";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";
import { initialPatch } from "../helpers/draft-fixture.mjs";

test.beforeEach(() => assertHostedApplication());
test("edits every project tab, imports a compressed cover in place, explains variable types and deletes from settings", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    stack.trackContext(context);
    const email = `workspace-${randomUUID()}@example.test`,
      password = `Workspace-${randomUUID()}`,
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
      p_patch: initialPatch("Mémoire douce"),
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
      page.getByRole("link", { name: "Ouvrir Mémoire douce", exact: true }),
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Mémoire douce",
    );
    await expect(
      page.locator(".project-navigation").getByRole("link"),
    ).toHaveCount(6);
    await expect(
      page
        .locator(".project-navigation")
        .getByRole("link", { name: "Images", exact: true }),
    ).toHaveCount(0);
    await page
      .getByLabel("Synopsis", { exact: true })
      .fill("Un texte conservé pendant l’import.");
    await page.getByLabel("Couverture", { exact: true }).setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from("invalid image"),
    });
    await page
      .getByLabel("Description de l’image", { exact: true })
      .fill("Une image verte");
    await activate(
      page.getByRole("button", { name: "Enregistrer", exact: true }),
    );
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "pas valides",
    );
    await expect(page.getByLabel("Synopsis", { exact: true })).toHaveValue(
      "Un texte conservé pendant l’import.",
    );
    const image = await sharp({
      create: { width: 1200, height: 800, channels: 3, background: "#b7d4a9" },
    })
      .png()
      .toBuffer();
    await page.getByLabel("Couverture", { exact: true }).setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: image,
    });
    await page
      .getByLabel("Description de l’image", { exact: true })
      .fill("Une image verte");
    await activate(
      page.getByRole("button", { name: "Enregistrer", exact: true }),
    );
    await expect(page.getByRole("status")).toContainText("enregistrées", {
      timeout: 15_000,
    });
    await expect(page.getByLabel("Synopsis", { exact: true })).toHaveValue(
      "Un texte conservé pendant l’import.",
    );
    let loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    if (loaded.error) throw loaded.error;
    expect(loaded.data.assets).toHaveLength(1);
    expect(loaded.data.assets[0].mimeType).toBe("image/webp");
    expect(loaded.data.assets[0].bytes).toBeLessThan(image.byteLength);
    expect(loaded.data.metadata.coverAssetId).toBe(loaded.data.assets[0].id);
    await expect(
      page.getByRole("img", { name: "Une image verte" }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole("img", { name: "Une image verte" })
          .evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
      )
      .toBe(true);
    await page.screenshot({
      path: test.info().outputPath("overview.png"),
      fullPage: true,
    });
    await activate(
      page.getByRole("link", { name: "Personnages", exact: true }),
    );
    await activate(
      page.getByRole("button", { name: "Nouveau personnage", exact: true }),
    );
    let dialog = page.getByRole("dialog", {
      name: "Nouveau personnage",
      exact: true,
    });
    await dialog.getByLabel("Nom d’affichage").fill("Emma");
    await activate(
      dialog.getByRole("button", { name: "Réutiliser une image", exact: true }),
    );
    await dialog
      .getByLabel("Images déjà importées")
      .selectOption(loaded.data.assets[0].id);
    await activate(
      dialog.getByRole("button", { name: "Ajouter", exact: true }),
    );
    await expect(
      page.getByRole("heading", { name: "Emma", exact: true }),
    ).toBeVisible();
    const character = page.locator(".project-entity").filter({
      has: page.getByRole("heading", { name: "Emma", exact: true }),
    });
    await activate(
      character.getByRole("button", { name: "Modifier", exact: true }),
    );
    dialog = page.getByRole("dialog", { name: "Modifier · Emma", exact: true });
    await dialog
      .getByLabel("Biographie")
      .fill("Une biographie conservée avec son portrait.");
    const portrait = await sharp({
      create: { width: 160, height: 160, channels: 3, background: "#cc9678" },
    })
      .png()
      .toBuffer();
    await dialog.getByLabel("Avatar", { exact: true }).setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: portrait,
    });
    await dialog
      .getByLabel("Description de l’image", { exact: true })
      .fill("Un portrait orange");
    await activate(
      dialog.getByRole("button", { name: "Enregistrer", exact: true }),
    );
    await expect(dialog).not.toBeVisible();
    await expect(character).toContainText(
      "Une biographie conservée avec son portrait.",
    );
    loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    const emma = loaded.data.characters.find(
      (c: { displayName: string }) => c.displayName === "Emma",
    );
    expect(emma.avatarAssetId).not.toBe(loaded.data.metadata.coverAssetId);
    expect(loaded.data.assets).toHaveLength(2);
    await expect
      .poll(() =>
        character
          .locator("img")
          .evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
      )
      .toBe(true);
    await page.screenshot({
      path: test.info().outputPath("characters.png"),
      fullPage: true,
    });
    await activate(
      page.getByRole("link", { name: "Conversations", exact: true }),
    );
    await activate(
      page.getByRole("button", { name: "Nouvelle conversation", exact: true }),
    );
    dialog = page.getByRole("dialog", {
      name: "Nouvelle conversation",
      exact: true,
    });
    await dialog.getByLabel("Titre", { exact: true }).fill("Emma et vous");
    await check(dialog.getByLabel("Emma", { exact: true }));
    await activate(
      dialog.getByRole("button", { name: "Ajouter", exact: true }),
    );
    await expect(
      page.getByRole("heading", { name: "Emma et vous", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("conversations.png"),
      fullPage: true,
    });
    await activate(page.getByRole("link", { name: "Variables", exact: true }));
    for (const [type, name, value, options] of [
      ["boolean", "Indice trouvé", "true", ""],
      ["integer", "Confiance", "10", ""],
      ["decimal", "Mesure", "1.5", ""],
      ["string", "Prénom", "Alex", ""],
      ["enum", "Humeur", "Neutre", "Calme\nNeutre\nMéfiant"],
    ] as const) {
      await activate(
        page.getByRole("button", { name: "Nouvelle variable", exact: true }),
      );
      dialog = page.getByRole("dialog", {
        name: "Nouvelle variable",
        exact: true,
      });
      if (type === "boolean") {
        await expect(dialog.getByLabel("Nom", { exact: true })).toBeFocused();
        await dialog
          .getByLabel("Nom", { exact: true })
          .fill("Saisie conservée");
        await page.keyboard.press("Escape");
        await expect(
          page.getByRole("button", { name: "Nouvelle variable", exact: true }),
        ).toBeFocused();
        await activate(
          page.getByRole("button", { name: "Nouvelle variable", exact: true }),
        );
        await expect(dialog.getByLabel("Nom", { exact: true })).toHaveValue(
          "Saisie conservée",
        );
      }
      await dialog.getByLabel("Nom", { exact: true }).fill(name);
      await dialog.getByLabel("Type de valeur").selectOption(type);
      if (type === "enum")
        await dialog
          .getByLabel("Valeurs possibles", { exact: true })
          .fill(options);
      if (type === "boolean" || type === "enum")
        await dialog
          .getByLabel("Valeur initiale", { exact: true })
          .selectOption(value);
      else
        await dialog.getByLabel("Valeur initiale", { exact: true }).fill(value);
      await expect(
        dialog.getByLabel("Valeurs possibles", { exact: true }),
      ).toHaveCount(type === "enum" ? 1 : 0);
      await activate(
        dialog.getByRole("button", { name: "Ajouter", exact: true }),
      );
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toBeVisible();
    }
    await page.screenshot({
      path: test.info().outputPath("variables.png"),
      fullPage: true,
    });
    loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    expect(
      Object.fromEntries(
        loaded.data.variables.map(
          (v: { name: string; initialValue: unknown }) => [
            v.name,
            v.initialValue,
          ],
        ),
      ),
    ).toEqual({
      "Indice trouvé": true,
      Confiance: 10,
      Mesure: 1.5,
      Prénom: "Alex",
      Humeur: "Neutre",
    });
    await activate(
      page.getByRole("link", { name: "Chapitres et scènes", exact: true }),
    );
    await activate(
      page.getByRole("button", { name: "Nouveau chapitre", exact: true }),
    );
    dialog = page.getByRole("dialog", {
      name: "Nouveau chapitre",
      exact: true,
    });
    await dialog.getByLabel("Titre", { exact: true }).fill("Un lendemain");
    await activate(
      dialog.getByRole("button", { name: "Ajouter", exact: true }),
    );
    await expect(
      page.getByRole("heading", { name: "Un lendemain", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("chapters.png"),
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await activate(page.locator(".project-heading-actions .is-primary"));
    await expect(page.locator(".studio-app")).toBeVisible();
    await activate(page.getByRole("button", { name: "Séquence", exact: true }));
    const libraryToggle = page.locator(".studio-add-button");
    if (
      !(await page.locator(".studio-left .library-block").first().isVisible())
    )
      await activate(libraryToggle);
    const imageBlock = page
      .locator(".studio-left .library-block")
      .filter({ hasText: "Message image" });
    if (test.info().project.use.isMobile) await activate(imageBlock);
    else await imageBlock.dblclick();
    const inspector = page.locator(
      ".sequence-inline-editor .studio-block-editor",
    );
    const narrativeImage = await sharp({
      create: { width: 800, height: 600, channels: 3, background: "#7b9cad" },
    })
      .png()
      .toBuffer();
    await inspector
      .getByLabel("Importer une image", { exact: true })
      .setInputFiles({
        name: "narrative.png",
        mimeType: "image/png",
        buffer: narrativeImage,
      });
    await inspector
      .getByLabel("Description de l’image", { exact: true })
      .fill("Un paysage bleu");
    await activate(
      inspector.getByRole("button", {
        name: "Importer cette image",
        exact: true,
      }),
    );
    await expect(inspector.getByLabel("Image privée")).not.toHaveValue("", {
      timeout: 15_000,
    });
    await expect(inspector.getByLabel("Légende", { exact: true })).toHaveValue(
      "narrative",
    );
    await expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
      "Enregistré en ligne",
    );
    loaded = await client.rpc("load_story_draft", { p_story_id: storyId });
    expect(loaded.data.assets).toHaveLength(3);
    const importedBlock = loaded.data.chapters[0].scenes[0].graph.blocks[0];
    expect(importedBlock.type).toBe("message.image");
    expect(
      loaded.data.assets.some(
        (a: { id: string }) => a.id === importedBlock.config.assetId,
      ),
    ).toBe(true);
    await activate(
      page
        .locator(".sequence-inline-editor")
        .getByRole("button", { name: "Fermer", exact: true }),
    );
    await activate(page.locator(".studio-project-back"));
    await activate(page.getByRole("link", { name: "Paramètres", exact: true }));
    await expect(
      page.getByRole("heading", { name: "Supprimer le projet", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("settings.png"),
      fullPage: true,
    });
    if (test.info().project.name === "chromium") {
      for (const width of [320, 375, 620, 768, 834, 1101, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const name of [
          "Présentation",
          "Chapitres et scènes",
          "Personnages",
          "Conversations",
          "Variables",
          "Paramètres",
        ]) {
          const tab = page
            .locator(".project-navigation")
            .getByRole("link", { name, exact: true });
          await activate(tab);
          await expect(tab).toHaveAttribute("aria-current", "page");
          await expect(page.locator("#panel-title")).toBeVisible();
          await expect(page.locator("#panel-title")).toHaveText(name);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
        await activate(
          page.getByRole("link", { name: "Variables", exact: true }),
        );
        await activate(
          page.getByRole("button", { name: "Nouvelle variable", exact: true }),
        );
        const variableDialog = page.getByRole("dialog", {
          name: "Nouvelle variable",
          exact: true,
        });
        await expect(
          variableDialog.getByLabel("Nom", { exact: true }),
        ).toBeFocused();
        const box = await variableDialog.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        if (width === 375 || width === 1440)
          await page.screenshot({
            path: test.info().outputPath(`variable-dialog-${width}.png`),
          });
        await page.keyboard.press("Escape");
        await expect(
          page.getByRole("button", { name: "Nouvelle variable", exact: true }),
        ).toBeFocused();
        if (width === 375 || width === 1440)
          await page.screenshot({
            path: test.info().outputPath(`variables-${width}.png`),
            fullPage: true,
          });
      }
      const themeButton = page.locator(".header-theme-toggle");
      for (let cycle = 0; cycle < 3; cycle++) {
        const theme = await page.locator("html").getAttribute("data-theme");
        if (theme === "dark") break;
        await activate(themeButton);
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          theme === "light" ? "dark" : "light",
        );
        await expect(themeButton).toBeEnabled();
      }
      expect(
        (await context.cookies()).find((c) => c.name === "unsent-theme")?.value,
      ).toBe("dark");
      await activate(page.locator(".language-switcher summary"));
      await activate(page.locator('.language-options a[hreflang="en"]'));
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator("#panel-title")).toBeVisible();
      await expect(page.locator("#panel-title")).toHaveText("Variables");
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await page.screenshot({
        path: test.info().outputPath("variables-dark-en.png"),
        fullPage: true,
      });
      await page.setViewportSize({ width: 375, height: 812 });
      await page.screenshot({
        path: test.info().outputPath("variables-dark-en-mobile.png"),
        fullPage: true,
      });
      await activate(page.locator(".language-switcher summary"));
      await activate(page.locator('.language-options a[hreflang="fr"]'));
      await expect(page.locator("html")).toHaveAttribute("lang", "fr");
      await activate(
        page.getByRole("link", { name: "Paramètres", exact: true }),
      );
    }
    await activate(
      page.getByRole("button", {
        name: "Supprimer cette histoire",
        exact: true,
      }),
    );
    dialog = page.getByRole("dialog", {
      name: "Supprimer cette histoire",
      exact: true,
    });
    await check(dialog.getByLabel("Je confirme la suppression définitive"));
    await activate(
      dialog.getByRole("button", {
        name: "Supprimer cette histoire",
        exact: true,
      }),
    );
    await expect(page).toHaveURL(/\/fr\/stories$/);
    await expect(
      page.getByRole("link", { name: "Ouvrir Mémoire douce", exact: true }),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  }));

test("preserves text and refuses to overwrite a concurrent edit after uploading an image", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(90_000);
    stack.trackContext(context);
    const email = `upload-race-${randomUUID()}@example.test`,
      password = `Race-${randomUUID()}`,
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
    const patch = initialPatch("Écriture partagée");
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
    await activate(
      page
        .getByRole("main")
        .getByRole("link", { name: "Mes histoires", exact: true }),
    );
    await activate(
      page.getByRole("link", { name: "Ouvrir Écriture partagée", exact: true }),
    );
    await page
      .getByLabel("Synopsis", { exact: true })
      .fill("Ma saisie reste ici.");
    const image = await sharp({
      create: { width: 80, height: 80, channels: 3, background: "#456745" },
    })
      .png()
      .toBuffer();
    await page.getByLabel("Couverture", { exact: true }).setInputFiles({
      name: "race.png",
      mimeType: "image/png",
      buffer: image,
    });
    await page
      .getByLabel("Description de l’image", { exact: true })
      .fill("Une image de test");
    let concurrentEdit = false;
    await page.route(
      new RegExp(`/fr/stories/${storyId}(?:\\?.*)?$`),
      async (route) => {
        if (
          route.request().method() === "POST" &&
          route.request().headers()["next-action"] &&
          !concurrentEdit
        ) {
          concurrentEdit = true;
          const current = await client.rpc("load_story_draft", {
            p_story_id: storyId,
          });
          if (current.error) throw current.error;
          expect(current.data.assets).toHaveLength(1);
          const edit = await client.rpc("save_story_draft", {
            p_story_id: storyId,
            p_command_id: randomUUID(),
            p_expected_revision: current.data.revision,
            p_patch: {
              metadata: {
                ...current.data.metadata,
                synopsis: "Texte de l’autre onglet.",
              },
            },
          });
          if (edit.error) throw edit.error;
        }
        await route.continue();
      },
    );
    await activate(
      page.getByRole("button", { name: "Enregistrer", exact: true }),
    );
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "autre modification",
      { timeout: 15000 },
    );
    await expect(page.getByLabel("Synopsis", { exact: true })).toHaveValue(
      "Ma saisie reste ici.",
    );
    const loaded = await client.rpc("load_story_draft", {
      p_story_id: storyId,
    });
    if (loaded.error) throw loaded.error;
    expect(concurrentEdit).toBe(true);
    expect(loaded.data.metadata.synopsis).toBe("Texte de l’autre onglet.");
    expect(loaded.data.metadata.coverAssetId).toBeUndefined();
    expect(loaded.data.assets).toHaveLength(1);
  }));
