import { activate, check } from "./activate";
import { expect, test, type Page, type BrowserContext } from "@playwright/test";
export async function assertStudio(page: Page, context: BrowserContext) {
  page.setDefaultTimeout(15_000);
  const errors: string[] = [];
  const capture = (error: Error) => errors.push(error.message);
  page.on("pageerror", capture);
  page.on("dialog", (dialog) => dialog.accept());
  // Follow the project navigation so pending RSC prefetches are not cancelled
  // by a test-only document replacement (WebKit: playwright/issues/42823).
  await activate(
    page
      .locator(".project-navigation")
      .getByRole("link", { name: /^Chapitres et scènes/ }),
  );
  await activate(
    page
      .getByRole("link", { name: "Ouvrir dans le Studio", exact: true })
      .first(),
  );
  await expect(page).toHaveURL(/\/studio\//);
  const studioURL = page.url();
  await expect(page.locator(".site-footer")).toHaveCount(0);
  await expect(page.locator(".site-header")).toHaveCount(0);
  await expect(page.locator("body")).toHaveClass("studio-body");
  await expect(
    page.getByRole("button", { name: "Séquence", exact: true }),
  ).toBeVisible();
  const small = (page.viewportSize()?.width ?? 1280) < 768;
  if (small)
    await expect(
      page.getByRole("button", { name: "Séquence", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  await activate(page.getByRole("button", { name: "Séquence", exact: true }));
  await activate(page.locator(".studio-preferences-menu summary"));
  await page
    .getByLabel("Configurer les blocs", { exact: true })
    .selectOption("sidebar");
  await expect(
    page.getByLabel("Configurer les blocs", { exact: true }),
  ).toBeEnabled();
  await activate(page.locator(".studio-preferences-menu summary"));
  if (small)
    await expect(
      page.getByRole("button", { name: "Ouvrir l’inspecteur", exact: true }),
    ).toBeDisabled();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const writer = () => page.locator(".studio-writer"),
    saved = () =>
      expect(page.getByRole("status", { name: "Sauvegarde" })).toHaveText(
        "Enregistré en ligne",
        { timeout: 15000 },
      );
  await activate(writer().locator(":scope > summary"));
  await check(writer().getByLabel("Un message par ligne"));
  await writer()
    .getByLabel("Texte du message", { exact: true })
    .fill(
      "Tu es encore là ?\nJe pensais que tu dormais.\nIl faut que je te raconte.",
    );
  if (small) {
    await page.evaluate(() => {
      Reflect.set(
        window,
        "__unsentViewportDescriptor",
        Object.getOwnPropertyDescriptor(window, "visualViewport"),
      );
      Object.defineProperty(window, "visualViewport", {
        configurable: true,
        value: { width: innerWidth, height: 260, offsetTop: 0 },
      });
      window.dispatchEvent(new Event("resize"));
    });
    await expect(page.locator(".studio-app")).toHaveAttribute(
      "data-keyboard",
      "true",
    );
    await expect(
      writer().getByRole("button", {
        name: "Ajouter les messages",
        exact: true,
      }),
    ).toBeInViewport({ ratio: 1 });
  }
  await activate(
    writer().getByRole("button", { name: "Ajouter les messages", exact: true }),
  );
  if (small) {
    await page.evaluate(() => {
      const descriptor = Reflect.get(window, "__unsentViewportDescriptor") as
        PropertyDescriptor | undefined;
      if (descriptor)
        Object.defineProperty(window, "visualViewport", descriptor);
      Reflect.deleteProperty(window, "__unsentViewportDescriptor");
      window.dispatchEvent(new Event("resize"));
    });
    await expect(page.locator(".studio-app")).toHaveAttribute(
      "data-keyboard",
      "false",
    );
  }
  await expect(page.locator(".sequence-card")).toHaveCount(3);
  await saved();
  await activate(page.locator(".sequence-card-select").first());
  await page
    .locator(".studio-right")
    .getByLabel("Texte du message", { exact: true })
    .fill("Tu es encore là, Emma ?");
  await saved();
  await activate(
    page
      .locator(".studio-right")
      .getByRole("button", { name: "Fermer", exact: true }),
  );
  await activate(page.locator(".studio-action-menu > summary"));
  await activate(page.getByRole("button", { name: "Dupliquer", exact: true }));
  await expect(page.locator(".sequence-card")).toHaveCount(3); // the copied block is independent of the displayed path
  await expect(page.locator(".studio-statusbar")).toContainText("4 blocs");
  await activate(
    page.getByRole("button", { name: "Annuler l’action", exact: true }),
  );
  await expect(page.locator(".studio-statusbar")).toContainText("3 blocs");
  await activate(page.getByRole("button", { name: "Rétablir", exact: true }));
  await expect(page.locator(".studio-statusbar")).toContainText("4 blocs");
  await activate(
    page.getByRole("button", { name: "Annuler l’action", exact: true }),
  );
  await saved();
  await page.reload();
  await activate(page.getByRole("button", { name: "Séquence", exact: true }));
  await expect(page.locator(".sequence-card")).toHaveCount(3);
  await expect(page.locator(".sequence-content").first()).toHaveText(
    "Tu es encore là, Emma ?",
  );
  await activate(
    page
      .locator(".sequence-card")
      .last()
      .getByRole("button", { name: "Insérer après", exact: true }),
  );
  const ending = page
    .locator(".studio-left .library-block")
    .filter({ hasText: "Fin de l’histoire" });
  if (small) await activate(ending);
  else await ending.dblclick();
  await page
    .locator(".studio-right")
    .getByLabel("Identifiant de fin", { exact: true })
    .fill("night-ending");
  await activate(
    page
      .locator(".studio-right")
      .getByRole("button", { name: "Fermer", exact: true }),
  );
  await expect(page.locator(".sequence-card")).toHaveCount(4);
  await saved();
  if (small) await activate(page.locator(".studio-action-menu > summary"));
  await activate(
    page.getByRole("button", { name: "Vérifications", exact: false }),
  );
  await expect(page.locator(".studio-checks")).toContainText(
    "Aucune entrée ou connexion manquante",
  );
  await activate(
    page
      .locator(".studio-checks")
      .getByRole("button", { name: "Fermer", exact: true }),
  );
  await page.screenshot({
    path: test
      .info()
      .outputPath(small ? "studio-mobile.png" : "studio-sequence.png"),
    fullPage: true,
  });
  await activate(page.getByRole("button", { name: "Canvas", exact: true }));
  await expect(page.locator(".react-flow__node")).toHaveCount(4);
  await expect(page.locator(".react-flow__node").last()).toBeInViewport();
  await expect(page.locator(".react-flow__node").first()).toHaveCSS(
    "opacity",
    "1",
  );
  const node = page.locator(".react-flow__node").first(),
    box = await node.boundingBox();
  if (!box) throw Error("Canvas node not visible");
  await page.mouse.move(box.x + 80, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 130, box.y + 70, { steps: 6 });
  await page.mouse.up();
  await saved();
  await page.screenshot({
    path: test
      .info()
      .outputPath(small ? "studio-canvas-mobile.png" : "studio-canvas.png"),
    fullPage: true,
  });
  await activate(page.getByRole("button", { name: "Séquence", exact: true }));
  await activate(page.locator(".sequence-card-select").first());
  if (await page.locator(".studio-right").isVisible())
    await activate(
      page
        .locator(".studio-right")
        .getByRole("button", { name: "Fermer", exact: true }),
    );
  if ((await writer().getAttribute("open")) === null)
    await activate(writer().locator(":scope > summary"));
  // A response lost before acknowledgement is replayed with the same operation.
  await page.route("**/studio/*/document", (route) => route.abort("failed"));
  await writer()
    .getByLabel("Texte du message", { exact: true })
    .fill("Message conservé hors connexion.");
  await activate(
    writer().getByRole("button", { name: "Ajouter le message", exact: true }),
  );
  await expect(
    page.getByRole("alert").filter({ hasText: "Envoi interrompu" }),
  ).toBeVisible({ timeout: 15000 });
  await page.reload();
  await expect(
    page.getByRole("alert").filter({ hasText: "écriture interrompue" }),
  ).toBeVisible();
  await activate(
    page.getByRole("button", { name: "Reprendre cette écriture", exact: true }),
  );
  await expect(
    page.getByRole("alert").filter({ hasText: "Envoi interrompu" }),
  ).toBeVisible({ timeout: 15000 });
  await page.unroute("**/studio/*/document");
  await activate(
    page.getByRole("button", { name: "Réessayer l’envoi", exact: true }),
  );
  await saved();
  await page.reload();
  await activate(page.getByRole("button", { name: "Séquence", exact: true }));
  await expect(
    page
      .locator(".sequence-content")
      .filter({ hasText: "Message conservé hors connexion." }),
  ).toBeVisible();
  if ((await writer().getAttribute("open")) === null)
    await activate(writer().locator(":scope > summary"));
  const other = await context.newPage();
  other.on("dialog", (d) => d.accept());
  await other.goto(studioURL);
  await activate(other.locator(".studio-writer > summary"));
  await other
    .locator(".studio-writer")
    .getByLabel("Texte du message", { exact: true })
    .fill("Écriture de l’autre onglet.");
  await activate(
    other
      .locator(".studio-writer")
      .getByRole("button", { name: "Ajouter le message", exact: true }),
  );
  await expect(other.getByRole("status", { name: "Sauvegarde" })).toHaveText(
    "Enregistré en ligne",
    { timeout: 15000 },
  );
  await writer()
    .getByLabel("Texte du message", { exact: true })
    .fill("Ma version en conflit.");
  await activate(
    writer().getByRole("button", { name: "Ajouter le message", exact: true }),
  );
  await expect(
    page.getByRole("alert").filter({ hasText: "Le projet a changé" }),
  ).toBeVisible({ timeout: 15000 });
  const downloadPromise = page.waitForEvent("download");
  await activate(
    page
      .getByRole("alert")
      .getByRole("button", { name: "Exporter la scène", exact: true }),
  );
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^unsent-scene-/);
  await activate(
    page.getByRole("button", {
      name: "Recharger la version en ligne",
      exact: true,
    }),
  );
  await activate(page.getByRole("button", { name: "Séquence", exact: true }));
  await expect(page.locator(".studio-statusbar")).toContainText("6 blocs");
  await expect(
    page
      .locator(".sequence-content")
      .filter({ hasText: "Ma version en conflit." }),
  ).toHaveCount(0);
  await other.close();
  await activate(page.locator(".studio-project-back"));
  await expect(page.locator(".site-footer")).toBeVisible();
  await expect(page.locator(".site-header")).toBeVisible();
  await expect(page.locator("body")).not.toHaveClass("studio-body");
  await activate(
    page
      .getByRole("link", { name: "Ouvrir dans le Studio", exact: true })
      .first(),
  );
  await expect(page).toHaveURL(studioURL);
  await expect(page.locator(".studio-app")).toBeVisible();
  await expect(page.locator(".site-header")).toHaveCount(0);
  expect(errors).toEqual([]);
  page.off("pageerror", capture);
  return studioURL;
}
