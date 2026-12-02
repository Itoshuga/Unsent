import { expect, test, type Locator, type Page } from "@playwright/test";
import { activate, check } from "./activate";

export async function checkStudioResourceShortcuts(
  page: Page,
  fields: Locator,
) {
  const shortcuts = page.locator(".studio-panel-switch");
  const resources = page.getByRole("dialog", {
    name: "Personnages et conversations",
  });
  const open = (name: string) =>
    activate(shortcuts.getByRole("button", { name, exact: true }));
  const close = () =>
    activate(resources.getByRole("button", { name: "Fermer", exact: true }));
  const originalText = await fields
    .getByLabel("Texte du message", { exact: true })
    .inputValue();

  await open("Personnages");
  await expect(
    resources.getByRole("button", { name: "Personnages", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await resources.getByLabel("Nom d’affichage", { exact: true }).fill("Nora");
  await activate(
    resources.getByRole("button", {
      name: "Ajouter le personnage",
      exact: true,
    }),
  );
  await expect(resources.getByRole("status")).toContainText(
    "Personnage ajouté",
  );
  await expect(resources.getByText("Nora", { exact: true })).toBeVisible();
  await close();

  await open("Conversations");
  await expect(
    resources.getByRole("button", { name: "Conversations", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await activate(
    resources.getByRole("button", {
      name: "Nouvelle conversation",
      exact: true,
    }),
  );
  await resources.getByLabel("Titre", { exact: true }).fill("Le dernier train");
  await check(resources.getByRole("checkbox", { name: "Nora", exact: true }));
  await page.screenshot({
    path: test.info().outputPath("studio-new-conversation.png"),
  });
  await activate(
    resources.getByRole("button", {
      name: "Ajouter la conversation",
      exact: true,
    }),
  );
  await expect(
    resources.getByRole("list", { name: "Conversations" }),
  ).toContainText("Le dernier train");
  await close();

  const chat = fields.getByLabel("Conversation", { exact: true });
  const sender = fields.getByLabel("Expéditeur", { exact: true });
  await chat.selectOption({ label: "Le dernier train" });
  await expect(sender.locator("option:checked")).toHaveText("Nora");
  await expect(
    fields.getByLabel("Texte du message", { exact: true }),
  ).toHaveValue(originalText);
  await chat.selectOption({ label: "Emma et vous" });
  await expect(sender.locator("option:checked")).toHaveText("Emma");
}
