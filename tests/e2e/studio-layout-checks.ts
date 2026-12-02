import { expect, test, type Page, type Locator } from "@playwright/test";

/** Additional layout checks use the same synthetic author and saved scene. */
export async function checkStudioLayout(page: Page, studioURL: string) {
  async function withinViewport(target: Locator) {
    await expect(target).toBeVisible();
    const box = await target.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(-1);
    expect(box!.x + box!.width).toBeLessThanOrEqual(
      page.viewportSize()!.width + 1,
    );
  }
  for (const width of [320, 375, 620, 768, 834, 1101, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await withinViewport(page.locator(".sequence-inline-editor"));
    await withinViewport(page.locator(".studio-toolbar"));
    await withinViewport(page.locator(".studio-editbar"));
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    const menu = page.locator(".studio-preferences-menu");
    await menu.locator("summary").click();
    await withinViewport(menu.locator(":scope > div"));
    await menu.locator("summary").click();
    if ([320, 768, 1440].includes(width))
      await page.screenshot({
        path: test.info().outputPath(`studio-sequence-${width}.png`),
      });
  }
  await page.setViewportSize({ width: 320, height: 800 });
  await page.locator(".studio-preferences-menu summary").click();
  await page
    .getByLabel("Configurer les blocs", { exact: true })
    .selectOption("dialog");
  const dialog = page.getByRole("dialog", {
    name: "Configuration du bloc",
    exact: true,
  });
  await withinViewport(dialog);
  await dialog
    .getByLabel("Expéditeur", { exact: true })
    .selectOption({ label: "Vous" });
  await expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
    "Enregistré en ligne",
    { timeout: 15000 },
  );
  await page.screenshot({
    path: test.info().outputPath("studio-dialog-320.png"),
  });
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  if (
    (await page.locator(".studio-preferences-menu").getAttribute("open")) ===
    null
  )
    await page.locator(".studio-preferences-menu summary").click();
  await page
    .getByLabel("Configurer les blocs", { exact: true })
    .selectOption("inline");
  await expect(
    page.getByLabel("Configurer les blocs", { exact: true }),
  ).toBeEnabled();
  await page.locator(".studio-preferences-menu summary").click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr/account");
  const theme = page.locator(".header-theme-toggle");
  for (let i = 0; i < 3; i++) {
    const current = await page.locator("html").getAttribute("data-theme");
    if (current === "dark") break;
    const next =
      current === "light" ? "dark" : current === "dark" ? "system" : "light";
    await theme.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", next);
  }
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto(studioURL);
  await page.getByRole("button", { name: "Séquence", exact: true }).click();
  await page.locator(".sequence-card-select").first().click();
  await withinViewport(page.locator(".sequence-inline-editor"));
  await page.screenshot({
    path: test.info().outputPath("studio-sequence-dark.png"),
  });
  await page.locator(".studio-language").click();
  await expect(page).toHaveURL(/\/en\/stories\//);
  await page.getByRole("button", { name: "Sequence", exact: true }).click();
  await page.locator(".sequence-card-select").first().click();
  await expect(
    page
      .locator(".sequence-inline-editor")
      .getByLabel("Sender", { exact: true }),
  ).toBeEnabled();
  await page.screenshot({
    path: test.info().outputPath("studio-sequence-en-dark.png"),
  });
  await page.locator(".studio-language").click();
  await expect(page).toHaveURL(/\/fr\/stories\//);
  await page.setViewportSize({ width: 1240, height: 720 });
  await page.getByRole("button", { name: "Canvas", exact: true }).click();
  const canvas = page.locator(".studio-flow");
  const message = canvas.locator(".react-flow__node").filter({
    has: page.locator(".studio-node-drag", { hasText: "Message texte" }),
  });
  await message.locator(".studio-node-drag").click();
  await expect(message.getByLabel("Expéditeur", { exact: true })).toBeVisible();
  await expect
    .poll(async () => {
      const pane = await canvas.boundingBox();
      const node = await message.boundingBox();
      return (
        !!pane &&
        !!node &&
        node.x >= pane.x - 1 &&
        node.y >= pane.y - 1 &&
        node.x + node.width <= pane.x + pane.width + 1 &&
        node.y + node.height <= pane.y + pane.height + 1
      );
    })
    .toBe(true);
  const sender = message.getByLabel("Expéditeur", { exact: true });
  await sender.click();
  await page.keyboard.press("e");
  await page.keyboard.press("Enter");
  await expect(sender.locator("option:checked")).toHaveText("Emma");
  await expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
    "Enregistré en ligne",
    { timeout: 15000 },
  );
  await page.screenshot({
    path: test.info().outputPath("studio-canvas-message-laptop.png"),
  });
}
