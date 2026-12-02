import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { activate } from "./activate";
import { initialPatch } from "../helpers/draft-fixture.mjs";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";

test.use({ timezoneId: "Pacific/Kiritimati" });
test.beforeEach(() => assertHostedApplication());

test("finds and sorts private drafts, preserves cancelled input and creates a customised story", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(120_000);
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    stack.trackContext(context);
    const email = `library-${randomUUID()}@example.test`,
      password = `Library-${randomUUID()}`;
    const created = await stack.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (created.error) throw created.error;
    const client = stack.client();
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    for (const title of [
      "Après la pluie",
      "À contretemps",
      "Le dernier message",
    ]) {
      const saved = await client.rpc("save_story_draft", {
        p_story_id: randomUUID(),
        p_command_id: randomUUID(),
        p_expected_revision: 0,
        p_patch: initialPatch(title),
        p_create: true,
      });
      if (saved.error) throw saved.error;
    }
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
    await expect(page.locator(".story-card")).toHaveCount(3);
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await page
      .getByRole("searchbox", { name: "Rechercher une histoire" })
      .fill("apres");
    await expect(page.locator(".story-card")).toHaveCount(1);
    await expect(page.locator(".story-card h3")).toHaveText("Après la pluie");
    await page.getByRole("searchbox").fill("introuvable");
    await expect(
      page.getByRole("heading", { name: "Aucune histoire ne correspond." }),
    ).toBeVisible();
    await activate(
      page
        .getByRole("button", { name: "Effacer la recherche", exact: true })
        .last(),
    );
    await page
      .getByRole("combobox", { name: "Trier les histoires" })
      .selectOption("alphabetical");
    await expect(page.locator(".story-card h3")).toHaveText([
      "À contretemps",
      "Après la pluie",
      "Le dernier message",
    ]);
    await activate(
      page.getByRole("link", { name: "Unsent · Accueil", exact: true }),
    );
    await activate(
      page.getByRole("link", {
        name: "Créer une nouvelle histoire",
        exact: true,
      }),
    );
    await expect(page.getByRole("dialog")).toBeVisible();
    await activate(
      page
        .getByRole("dialog")
        .getByRole("button", { name: "Annuler", exact: true }),
    );
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(page).toHaveURL(/\/fr\/stories$/);
    const trigger = page.getByRole("button", {
      name: "Nouvelle histoire",
      exact: true,
    });
    await activate(trigger);
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Titre", { exact: true })).toBeFocused();
    await dialog.getByLabel("Titre", { exact: true }).fill("Les heures bleues");
    await activate(
      dialog.getByRole("button", { name: "Annuler", exact: true }),
    );
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await activate(trigger);
    await expect(dialog.getByLabel("Titre", { exact: true })).toHaveValue(
      "Les heures bleues",
    );
    await dialog
      .getByLabel("Langue de l’histoire", { exact: true })
      .selectOption("other");
    await dialog.getByLabel("Code de la langue", { exact: true }).fill("_");
    await activate(
      dialog.getByRole("button", { name: "Créer une histoire", exact: true }),
    );
    await expect(dialog.getByRole("alert")).toContainText(
      "Vérifiez les champs",
    );
    await expect(dialog.getByLabel("Titre", { exact: true })).toHaveValue(
      "Les heures bleues",
    );
    await dialog.getByLabel("Code de la langue", { exact: true }).fill("es");
    await activate(dialog.locator(".story-create-options summary"));
    await dialog.getByLabel("Nom du personnage joueur").fill("Alex");
    await dialog
      .getByLabel("Premier chapitre", { exact: true })
      .fill("Le départ");
    await dialog
      .getByLabel("Première scène", { exact: true })
      .fill("Une rencontre");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await activate(
      dialog.getByRole("button", { name: "Créer une histoire", exact: true }),
    );
    await expect(page).toHaveURL(/\/fr\/stories\/[a-f0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Les heures bleues",
    );
    const storyId = new URL(page.url()).pathname.split("/").at(-1);
    const draft = await client.rpc("load_story_draft", { p_story_id: storyId });
    if (draft.error) throw draft.error;
    expect(draft.data.metadata.language).toBe("es");
    expect(draft.data.characters[0].displayName).toBe("Alex");
    expect(draft.data.chapters[0].title).toBe("Le départ");
    expect(draft.data.chapters[0].scenes[0].title).toBe("Une rencontre");
    await page.goto("/en/stories");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "My stories",
    );
    await expect(page.locator(".story-card")).toHaveCount(4);
    await expect(
      page.getByRole("searchbox", { name: "Search stories" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  }));
