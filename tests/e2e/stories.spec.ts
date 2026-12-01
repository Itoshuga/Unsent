import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { test, expect } from "@playwright/test";
import { assertLocalApplication, localStack } from "../helpers/local-stack.mjs";

test.beforeEach(() => assertLocalApplication());
test("creates and edits a private world, protects concurrent edits, imports images and duplicates and deletes safely", async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  const stack = localStack(),
    email = `author-${randomUUID()}@example.test`,
    password = `Author-${randomUUID()}`;
  const created = await stack.admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: "Auteur test" },
  });
  if (created.error) throw created.error;
  const user = created.data.user!;
  try {
    await page.goto("/fr/sign-in");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await expect(page).toHaveURL(/\/fr\/account$/);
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
    await page.goto("/fr/stories");
    await expect(
      page.getByRole("heading", {
        name: "Votre première histoire attend ses premiers mots.",
      }),
    ).toBeVisible();
    await page.getByLabel("Titre", { exact: true }).fill("Après minuit");
    await page
      .getByRole("button", { name: "Créer une histoire", exact: true })
      .click();
    await expect(page).toHaveURL(/\/fr\/stories\/[a-f0-9-]+$/);
    const storyURL = page.url();
    await page
      .getByLabel("Synopsis", { exact: true })
      .fill("Une conversation que personne n’a oubliée.");
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .first()
      .click();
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
    await page
      .getByLabel("Titre", { exact: true })
      .fill("Après minuit, encore");
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .first()
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Après minuit, encore",
    );
    await other
      .getByRole("button", { name: "Enregistrer", exact: true })
      .first()
      .click();
    await expect(other.getByRole("main").getByRole("alert")).toContainText(
      "autre modification",
    );
    await expect(other.getByLabel("Synopsis", { exact: true })).toHaveValue(
      "Saisie à conserver",
    );
    await other.close();
    await page
      .getByRole("link", { name: "Chapitres et scènes", exact: true })
      .click();
    await page.getByText("Nouveau chapitre", { exact: true }).click();
    let form = page.locator(".add-entity[open] > form").last();
    await form.getByLabel("Titre", { exact: true }).fill("Le lendemain");
    await form.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Le lendemain", exact: true }),
    ).toBeVisible();
    let section = page.locator("section.author-section").filter({
      has: page.getByRole("heading", { name: "Le lendemain", exact: true }),
    });
    await section.getByText("Nouvelle scène", { exact: true }).click();
    form = section.locator(".add-entity[open] form");
    await form.getByLabel("Titre", { exact: true }).fill("Un appel");
    await form.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Un appel", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Personnages", exact: true }).click();
    await page.getByText("Nouveau personnage", { exact: true }).click();
    form = page.locator(".add-entity[open] form");
    await form.getByLabel("Nom d’affichage", { exact: true }).fill("Emma");
    await form.getByLabel("Biographie").fill("Elle garde les conversations.");
    await form.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Emma", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Conversations", exact: true })
      .click();
    await page.getByText("Nouvelle conversation", { exact: true }).click();
    form = page.locator(".add-entity[open] form");
    await form.getByLabel("Titre", { exact: true }).fill("Emma et vous");
    await form.getByLabel("Vous", { exact: true }).check();
    await form.getByLabel("Emma", { exact: true }).check();
    await form.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Emma et vous", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Personnages", exact: true }).click();
    section = page.locator("section.author-section").filter({
      has: page.getByRole("heading", { name: "Emma", exact: true }),
    });
    await section.getByText("Supprimer", { exact: true }).first().click();
    await section.getByLabel("Je confirme la suppression définitive").check();
    await section
      .getByRole("button", { name: "Supprimer", exact: true })
      .click();
    await expect(section.getByRole("alert")).toContainText("encore utilisé");
    await page.getByRole("link", { name: "Variables", exact: true }).click();
    await page.getByText("Nouvelle variable", { exact: true }).click();
    form = page.locator(".add-entity[open] form");
    await form.getByLabel("Nom", { exact: true }).fill("Confiance");
    await form.getByLabel("Type de valeur").selectOption("integer");
    await form.getByLabel("Valeur initiale").fill("10");
    await form.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Confiance", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Images", exact: true }).click();
    await page.getByText("Importer une image", { exact: true }).first().click();
    form = page.locator(".add-entity[open] form");
    await form.getByLabel("Image", { exact: true }).setInputFiles({
      name: "invalid.png",
      mimeType: "image/png",
      buffer: Buffer.from("not an image"),
    });
    await form.getByLabel("Nom de la ressource").fill("Couverture nocturne");
    await form
      .getByLabel("Description visuelle accessible")
      .fill("Une couleur verte");
    await form
      .getByRole("button", { name: "Importer une image", exact: true })
      .click();
    await expect(form.getByRole("alert")).toContainText("pas valides");
    await expect(form.getByLabel("Nom de la ressource")).toHaveValue(
      "Couverture nocturne",
    );
    const image = await sharp({
      create: { width: 96, height: 72, channels: 3, background: "#c3ec98" },
    })
      .png()
      .toBuffer();
    await form.getByLabel("Image", { exact: true }).setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: image,
    });
    await form
      .getByRole("button", { name: "Importer une image", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Couverture nocturne", exact: true }),
    ).toBeVisible();
    const img = page.getByRole("img", { name: "Une couleur verte" });
    await expect(img).toBeVisible();
    const imageURL = await img.getAttribute("src");
    expect(imageURL).toBeTruthy();
    const response = await page.request.get(imageURL!);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("private");
    await page.getByRole("link", { name: "Présentation", exact: true }).click();
    await page
      .getByLabel("Couverture", { exact: true })
      .selectOption({ label: "Couverture nocturne" });
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .first()
      .click();
    await expect(page.getByRole("status")).toBeVisible();
    await page.getByLabel("Titre de la copie").fill("Copie après minuit");
    await page.getByRole("button", { name: "Dupliquer", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Copie après minuit",
    );
    expect(page.url().split("?")[0]).not.toBe(storyURL);
    await page.getByRole("link", { name: "Images", exact: true }).click();
    await expect(
      page.getByRole("img", { name: "Une couleur verte" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("link", { name: "Présentation", exact: true }).click();
    await page
      .getByText("Supprimer cette histoire", { exact: true })
      .first()
      .click();
    await page.getByLabel("Je confirme la suppression définitive").check();
    await page
      .getByRole("button", { name: "Supprimer cette histoire", exact: true })
      .click();
    await expect(page).toHaveURL(/\/fr\/stories$/);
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
    await anonymous.close();
  } finally {
    const objects = await stack.admin
      .from("media_objects")
      .select("storage_path,thumbnail_path")
      .eq("owner_id", user.id);
    const paths = (objects.data || []).flatMap((o) => [
      o.storage_path,
      o.thumbnail_path,
    ]);
    if (paths.length)
      await stack.admin.storage.from("story-images").remove(paths);
    const removed = await stack.admin
      .from("stories")
      .delete()
      .eq("owner_id", user.id);
    if (removed.error) throw removed.error;
    await stack.admin.from("media_objects").delete().eq("owner_id", user.id);
    await stack.admin
      .from("story_write_receipts")
      .delete()
      .eq("owner_id", user.id);
    const result = await stack.admin.auth.admin.deleteUser(user.id);
    if (result.error) throw result.error;
  }
});
