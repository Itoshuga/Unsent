import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { activate, check } from "./activate";

export async function checkStudioResourceShortcuts(
  page: Page,
  fields: Locator,
) {
  const originalText = await fields
    .getByLabel("Texte du message", { exact: true })
    .inputValue();
  const left = page.locator(".studio-left");
  async function open(tab: string) {
    const trigger = page
      .locator(".studio-panel-switch")
      .getByRole("button", { name: tab, exact: true });
    if ((await trigger.getAttribute("aria-pressed")) !== "true")
      await activate(trigger);
  }
  async function close() {
    const button = left.locator(".studio-panel-close");
    if (await button.isVisible()) await activate(button);
  }
  const dialog = (name: string) =>
    page.getByRole("dialog", { name, exact: true });
  const click = (root: Locator, name: string) =>
    activate(root.getByRole("button", { name, exact: true }));
  await open("Personnages");
  await click(left, "Nouveau personnage");
  const person = dialog("Nouveau personnage");
  await person.getByLabel("Nom d’affichage").fill("Nora");
  const photo = await sharp({
    create: { width: 96, height: 96, channels: 3, background: "#61784e" },
  })
    .png()
    .toBuffer();
  await person
    .getByLabel("Photo du personnage (facultative)", { exact: true })
    .setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: photo,
    });
  await click(person, "Ajouter le personnage");
  await expect(left.getByText("Nora", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  await click(left, "Modifier · Nora");
  const edit = dialog("Modifier le personnage");
  await expect(edit.locator(".inline-image-preview img")).toBeVisible();
  await expect
    .poll(() =>
      edit
        .locator(".inline-image-preview img")
        .evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.screenshot({
    path: test.info().outputPath("studio-character.png"),
  });
  await edit.getByLabel("Nom d’affichage").fill("Nora Lune");
  await click(edit, "Enregistrer");
  await expect(edit).not.toBeVisible();
  await close();
  await open("Conversations");
  await click(left, "Nouvelle conversation");
  const conversation = dialog("Nouvelle conversation");
  await conversation.getByLabel("Titre", { exact: true }).fill("Le train");
  await check(
    conversation.getByRole("checkbox", { name: "Nora Lune", exact: true }),
  );
  await page.screenshot({
    path: test.info().outputPath("studio-new-conversation.png"),
  });
  await click(conversation, "Ajouter la conversation");
  await click(left, "Modifier · Le train");
  const chatEdit = dialog("Modifier la conversation");
  await chatEdit.getByLabel("Titre", { exact: true }).fill("Le dernier train");
  await click(chatEdit, "Enregistrer");
  await expect(chatEdit).not.toBeVisible();
  await close();
  const chat = fields.getByLabel("Conversation", { exact: true }),
    sender = fields.getByLabel("Expéditeur", { exact: true });
  await chat.selectOption({ label: "Le dernier train" });
  await expect(sender.locator("option:checked")).toHaveText("Nora Lune");
  await expect(
    fields.getByLabel("Texte du message", { exact: true }),
  ).toHaveValue(originalText);
  // A participant can be removed once the conversation that uses it is gone.
  await open("Personnages");
  await click(left, "Supprimer · Nora Lune");
  const delPerson = dialog("Supprimer · Nora Lune");
  await click(delPerson, "Supprimer");
  await expect(delPerson.getByRole("alert")).toBeVisible();
  await click(delPerson, "Annuler");
  await close();
  await open("Conversations");
  await click(left, "Supprimer · Le dernier train");
  const deleteChat = dialog("Supprimer · Le dernier train");
  await click(deleteChat, "Supprimer");
  await expect(deleteChat.getByRole("alert")).toBeVisible();
  await click(deleteChat, "Annuler");
  await close();
  await chat.selectOption({ label: "Emma et vous" });
  await expect(sender.locator("option:checked")).toHaveText("Emma");
  await open("Conversations");
  await click(left, "Supprimer · Le dernier train");
  await click(dialog("Supprimer · Le dernier train"), "Supprimer");
  await expect(left.getByText("Le dernier train", { exact: true })).toHaveCount(
    0,
  );
  await close();
  await open("Personnages");
  await click(left, "Supprimer · Nora Lune");
  await click(delPerson, "Supprimer");
  await expect(left.getByText("Nora Lune", { exact: true })).toHaveCount(0);
  await close();
}
