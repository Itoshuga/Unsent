import { expect, test, type Page } from "@playwright/test";

export async function checkStudioContextMenus(page: Page) {
  const steps = page.locator(".sequence-card");
  const initialCount = await steps.count();
  const menu = page.getByRole("menu", { name: "Menu contextuel" });
  const item = (name: string) =>
    menu.getByRole("menuitem", { name, exact: true });
  const first = steps.first().locator(".sequence-card-select");
  const heading = page.locator(".sequence-page-heading h2");

  // The text field owns its native editing menu even when its card is selected.
  const field = page.locator(".sequence-inline-editor textarea");
  await expect(field).toBeVisible();
  expect(
    await field.evaluate((el) =>
      el.dispatchEvent(
        new MouseEvent("contextmenu", { bubbles: true, cancelable: true }),
      ),
    ),
  ).toBe(true);
  await expect(menu).toHaveCount(0);

  await first.click({ button: "right" });
  await expect(item("Copier")).toBeFocused();
  await expect(item("Coller")).toHaveCount(0);
  await item("Copier").click();
  await heading.click({ button: "right" });
  await item("Coller").click();
  await expect(steps).toHaveCount(initialCount + 1);
  await expect(steps.last()).toContainText("Attente");

  await first.focus();
  await page.keyboard.press("Shift+F10");
  await page.keyboard.press("ArrowDown");
  await expect(item("Dupliquer")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(steps).toHaveCount(initialCount + 2);
  const duplicate = steps.nth(1);
  const duplicateId = await duplicate.getAttribute("data-step-id");
  await duplicate.locator(".sequence-step-meta").click({ button: "right" });
  page.once("dialog", (dialog) => dialog.accept());
  await item("Supprimer").click();
  await expect(page.locator(`[data-step-id="${duplicateId}"]`)).toHaveCount(0);
  await page
    .getByRole("button", { name: "Annuler l’action", exact: true })
    .click();
  await expect(steps).toHaveCount(initialCount + 2);
  await heading.click({ button: "right" });
  await item("Organiser").click();
  await expect(steps.first().getByRole("checkbox")).toBeVisible();

  await page.getByRole("button", { name: "Canvas", exact: true }).click();
  const canvas = page.locator(".studio-flow");
  const nodes = canvas.locator(".react-flow__node");
  await expect(nodes).toHaveCount(initialCount + 2);
  const ids = await nodes.evaluateAll((els) =>
    els.map((el) => el.getAttribute("data-id")),
  );
  const target = await canvas.evaluate((el) => {
    const pane = el.querySelector(".react-flow__pane")!;
    const view = el.querySelector(".react-flow__viewport")!;
    const rect = pane.getBoundingClientRect();
    const transform = new DOMMatrixReadOnly(getComputedStyle(view).transform);
    for (let y = rect.top + 45; y < rect.bottom - 45; y += 30)
      for (let x = rect.left + 50; x < rect.right - 50; x += 35) {
        if (document.elementFromPoint(x, y) === pane)
          return {
            x,
            y,
            flowX: (x - rect.left - transform.e) / transform.a,
            flowY: (y - rect.top - transform.f) / transform.d,
          };
      }
    throw Error("No exposed canvas background");
  });
  await page.mouse.click(target.x, target.y, { button: "right" });
  await item("Coller").click();
  await expect(nodes).toHaveCount(initialCount + 3);
  const pasted = await nodes.evaluateAll((els, known) => {
    const node = els.find((el) => !known.includes(el.getAttribute("data-id")))!;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform);
    return { x: matrix.e, y: matrix.f };
  }, ids);
  expect(Math.abs(pasted.x - target.flowX)).toBeLessThan(2);
  expect(Math.abs(pasted.y - target.flowY)).toBeLessThan(2);
  await nodes.first().locator(".studio-node-drag").click({ button: "right" });
  await expect(item("Supprimer")).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("studio-block-menu.png"),
  });
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await canvas.focus();
  await page.keyboard.press("Shift+F10");
  await item("Organiser").click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
    "Enregistré en ligne",
    { timeout: 15000 },
  );
}
