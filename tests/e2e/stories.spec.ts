import { assertPlayer } from "./player-checks";
import { preparePlayerFixture } from "../helpers/player-fixture.mjs";
import { activate, check } from "./activate";
import { assertStudio } from "./studio-checks";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { test, expect } from "@playwright/test";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";

test.beforeEach(() => assertHostedApplication());
test("creates and edits a private world, protects concurrent edits, imports images and duplicates and deletes safely", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(360_000);
    context.setDefaultTimeout(15_000);
    stack.trackContext(context);
    const email = `author-${randomUUID()}@example.test`,
      password = `Author-${randomUUID()}`;
    const created = await stack.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: "Auteur test" },
    });
    if (created.error) throw created.error;
    await page.goto("/fr/sign-in");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await activate(
      page.getByRole("button", { name: "Se connecter", exact: true }),
    );
    await expect(page).toHaveURL(/\/fr\/account$/);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/fr");
    await expect(
      page.getByRole("link", { name: "Retrouver mes histoires" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Entrer dans l’histoire" }),
    ).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByRole("link", { name: "Mon espace", exact: true }),
    ).toBeVisible();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Inscription" })).toHaveCount(
      0,
    );
    await activate(footer.getByRole("link", { name: "Mes histoires" }));
    await expect(page).toHaveURL(/\/fr\/stories$/);
    await expect(
      footer.getByRole("link", { name: "Mes parties" }),
    ).toHaveAttribute("href", "/fr/progression");
    await expect(
      page.getByRole("heading", {
        name: "Votre première histoire attend ses premiers mots.",
      }),
    ).toBeVisible();
    await activate(
      page.getByRole("button", { name: "Nouvelle histoire", exact: true }),
    );
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByLabel("Titre", { exact: true }).fill("Après minuit");
    await activate(
      page.getByRole("button", { name: "Créer une histoire", exact: true }),
    );
    await expect(page).toHaveURL(/\/fr\/stories\/[a-f0-9-]+$/);
    const storyURL = page.url();
    await page
      .getByLabel("Synopsis", { exact: true })
      .fill("Une conversation que personne n’a oubliée.");
    await activate(
      page.getByRole("button", { name: "Enregistrer", exact: true }).first(),
    );
    await expect(page.getByRole("status")).toContainText("enregistrées");
    await page.reload();
    await expect(page.getByLabel("Synopsis", { exact: true })).toHaveValue(
      "Une conversation que personne n’a oubliée.",
    );
    const other = await context.newPage();
    await other.goto(storyURL);
    await other
      .getByLabel("Synopsis", { exact: true })
      .fill("Saisie à conserver");
    await expect(other.getByLabel("Synopsis", { exact: true })).toHaveValue(
      "Saisie à conserver",
    );
    await page
      .getByLabel("Titre", { exact: true })
      .fill("Après minuit, encore");
    await activate(
      page.getByRole("button", { name: "Enregistrer", exact: true }).first(),
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Après minuit, encore",
    );
    await activate(
      other.getByRole("button", { name: "Enregistrer", exact: true }).first(),
    );
    await expect(other.getByRole("main").getByRole("alert")).toContainText(
      "autre modification",
    );
    await expect(other.getByLabel("Synopsis", { exact: true })).toHaveValue(
      "Saisie à conserver",
    );
    await other.close();
    await activate(
      page.getByRole("link", { name: "Chapitres et scènes", exact: true }),
    );
    await activate(
      page.getByRole("button", { name: "Nouveau chapitre", exact: true }),
    );
    let form = page.getByRole("dialog", {
      name: "Nouveau chapitre",
      exact: true,
    });
    await form.getByLabel("Titre", { exact: true }).fill("Le lendemain");
    await activate(form.getByRole("button", { name: "Ajouter", exact: true }));
    await expect(
      page.getByRole("heading", { name: "Le lendemain", exact: true }),
    ).toBeVisible({ timeout: 15_000 });
    let section = page.locator("section.author-section").filter({
      has: page.getByRole("heading", { name: "Le lendemain", exact: true }),
    });
    await activate(
      section.getByRole("button", { name: "Nouvelle scène", exact: true }),
    );
    form = page.getByRole("dialog", {
      name: "Nouvelle scène · Le lendemain",
      exact: true,
    });
    await form.getByLabel("Titre", { exact: true }).fill("Un appel");
    await activate(form.getByRole("button", { name: "Ajouter", exact: true }));
    await expect(
      page.getByRole("heading", { name: "Un appel", exact: true }),
    ).toBeVisible();
    await activate(
      page.getByRole("link", { name: "Personnages", exact: true }),
    );
    await activate(
      page.getByRole("button", { name: "Nouveau personnage", exact: true }),
    );
    form = page.getByRole("dialog", {
      name: "Nouveau personnage",
      exact: true,
    });
    await form.getByLabel("Nom d’affichage", { exact: true }).fill("Emma");
    await form.getByLabel("Biographie").fill("Elle garde les conversations.");
    await activate(form.getByRole("button", { name: "Ajouter", exact: true }));
    await expect(
      page.getByRole("heading", { name: "Emma", exact: true }),
    ).toBeVisible();
    await activate(
      page.getByRole("link", { name: "Conversations", exact: true }),
    );
    await activate(
      page.getByRole("button", { name: "Nouvelle conversation", exact: true }),
    );
    form = page.getByRole("dialog", {
      name: "Nouvelle conversation",
      exact: true,
    });
    await form.getByLabel("Titre", { exact: true }).fill("Emma et vous");
    await check(form.getByLabel("Vous", { exact: true }));
    await check(form.getByLabel("Emma", { exact: true }));
    await activate(form.getByRole("button", { name: "Ajouter", exact: true }));
    await expect(
      page.getByRole("heading", { name: "Emma et vous", exact: true }),
    ).toBeVisible();
    await activate(
      page.getByRole("link", { name: "Personnages", exact: true }),
    );
    section = page.locator("section.author-section").filter({
      has: page.getByRole("heading", { name: "Emma", exact: true }),
    });
    await activate(
      section.getByRole("button", { name: "Supprimer", exact: true }),
    );
    const deletion = page.getByRole("dialog", {
      name: "Supprimer",
      exact: true,
    });
    await check(deletion.getByLabel("Je confirme la suppression définitive"));
    await activate(
      deletion.getByRole("button", { name: "Supprimer", exact: true }),
    );
    await expect(deletion.getByRole("alert")).toContainText("encore utilisé");
    await activate(
      deletion.getByRole("button", { name: "Fermer", exact: true }),
    );
    await activate(page.getByRole("link", { name: "Variables", exact: true }));
    await activate(
      page.getByRole("button", { name: "Nouvelle variable", exact: true }),
    );
    form = page.getByRole("dialog", { name: "Nouvelle variable", exact: true });
    await form.getByLabel("Nom", { exact: true }).fill("Confiance");
    await form.getByLabel("Type de valeur").selectOption("integer");
    await form.getByLabel("Valeur initiale").fill("10");
    await activate(form.getByRole("button", { name: "Ajouter", exact: true }));
    await expect(
      page.getByRole("heading", { name: "Confiance", exact: true }),
    ).toBeVisible();
    const studioURL = await assertStudio(page, context);
    await activate(page.locator(".studio-project-back"));
    await activate(
      page.getByRole("link", { name: "Présentation", exact: true }),
    );
    form = page.getByRole("main");
    await form.getByLabel("Couverture", { exact: true }).setInputFiles({
      name: "invalid.png",
      mimeType: "image/png",
      buffer: Buffer.from("not an image"),
    });
    await form
      .getByLabel("Description de l’image", { exact: true })
      .fill("Une couleur verte");
    await activate(
      form.getByRole("button", { name: "Enregistrer", exact: true }),
    );
    await expect(form.getByRole("alert")).toContainText("pas valides");
    const image = await sharp({
      create: { width: 96, height: 72, channels: 3, background: "#c3ec98" },
    })
      .png()
      .toBuffer();
    await form.getByLabel("Couverture", { exact: true }).setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: image,
    });
    await form
      .getByLabel("Description de l’image", { exact: true })
      .fill("Une couleur verte");
    await activate(
      form.getByRole("button", { name: "Enregistrer", exact: true }),
    );
    await expect(page.getByRole("status")).toContainText("enregistrées", {
      timeout: 15000,
    });
    const img = page.getByRole("img", { name: "Une couleur verte" });
    await expect(img).toBeVisible();
    const imageURL = await img.getAttribute("src");
    expect(imageURL).toBeTruthy();
    const response = await page.request.get(imageURL!);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("private");
    const fixtureClient = stack.client();
    const fixtureLogin = await fixtureClient.auth.signInWithPassword({
      email,
      password,
    });
    expect(fixtureLogin.error).toBeNull();
    const fixture = await preparePlayerFixture(
      fixtureClient,
      storyURL.split("/").at(-1)!,
    );
    await assertPlayer(page, context, storyURL, fixture);
    await page.goto(storyURL);
    await activate(page.locator(".project-back"));
    await expect(page).toHaveURL(/\/fr\/stories$/);
    const libraryCard = page.locator(".story-card").filter({
      has: page.getByRole("heading", {
        name: "Après minuit, encore",
        exact: true,
      }),
    });
    await expect(libraryCard.locator("img")).toBeVisible();
    await activate(libraryCard.getByRole("link"));
    await activate(page.getByRole("link", { name: "Paramètres", exact: true }));
    await activate(
      page.getByRole("button", { name: "Dupliquer", exact: true }),
    );
    await page
      .getByRole("dialog")
      .getByLabel("Titre de la copie")
      .fill("Copie après minuit");
    await activate(
      page
        .getByRole("dialog")
        .getByRole("button", { name: "Dupliquer", exact: true }),
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Copie après minuit",
    );
    expect(page.url().split("?")[0]).not.toBe(storyURL);
    await page.goto(page.url().split("?")[0] + "?view=assets");
    await expect(
      page.getByRole("img", { name: "Une couleur verte" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await activate(page.getByRole("link", { name: "Paramètres", exact: true }));
    await activate(
      page.getByRole("button", {
        name: "Supprimer cette histoire",
        exact: true,
      }),
    );
    await check(
      page
        .getByRole("dialog")
        .getByLabel("Je confirme la suppression définitive"),
    );
    await activate(
      page.getByRole("dialog").getByRole("button", {
        name: "Supprimer cette histoire",
        exact: true,
      }),
    );
    await expect(page).toHaveURL(/\/fr\/stories$/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: "Copie après minuit", exact: true }),
    ).toHaveCount(0);
    await page.goto(storyURL + "?view=assets");
    await expect(
      page.getByRole("img", { name: "Une couleur verte" }),
    ).toBeVisible();
    const anonymous = await context.browser()!.newContext();
    const guest = await anonymous.newPage();
    await guest.goto(storyURL);
    await expect(guest).toHaveURL(/\/fr\/sign-in$/);
    expect((await guest.request.get(imageURL!)).status()).toBe(401);
    await guest.goto(studioURL);
    await expect(guest).toHaveURL(/\/fr\/sign-in$/);
    await guest.goto(storyURL + "/player");
    await expect(guest).toHaveURL(/\/fr\/sign-in$/);
    const sourceQuery = new URLSearchParams({
      scope: "scene",
      revision: String(fixture.revision),
      chapterId: fixture.chapterId,
      sceneId: fixture.sceneId,
      blockId: "",
    });
    expect(
      (
        await guest.request.get(storyURL + "/player-source?" + sourceQuery)
      ).status(),
    ).toBe(401);
    await anonymous.close();
  }));
