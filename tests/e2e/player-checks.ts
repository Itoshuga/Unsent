import { expect, test, type Page, type BrowserContext } from "@playwright/test";
import { activate } from "./activate";
export async function assertPlayer(
  page: Page,
  context: BrowserContext,
  storyURL: string,
  fixture: { sceneId: string; chapterId: string; revision: number },
) {
  const { sceneId, chapterId, revision } = fixture;
  for (const scope of ["story", "chapter", "scene", "block"]) {
    const q = new URLSearchParams({
      scope,
      revision: String(revision),
      sceneId,
      chapterId,
      blockId: "photo",
    });
    const response = await page.request.get(storyURL + "/player-source?" + q);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(
      (body.source.simulationStart ?? body.source.story.entryPoint).blockId,
    ).toBe(scope === "block" ? "photo" : "greeting");
    q.set("revision", String(revision - 1));
    expect(
      (await page.request.get(storyURL + "/player-source?" + q)).status(),
    ).toBe(409);
  }
  const errors: string[] = [];
  const capture = (e: Error) => errors.push(e.message);
  page.on("pageerror", capture);
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.put;
    Reflect.set(
      window,
      "__unsentFailRunSave",
      !sessionStorage.getItem("unsent-player-fault-done"),
    );
    IDBObjectStore.prototype.put = function (value, ...keys) {
      if (
        this.name === "runs" &&
        Reflect.get(window, "__unsentFailRunSave") &&
        value?.state?.mode === "play" &&
        value?.state?.revision > 0
      )
        throw new DOMException("Injected quota failure", "QuotaExceededError");
      return original.call(this, value, ...keys);
    };
  });
  await page.goto(storyURL + "/player");
  await expect(page.locator(".site-footer")).toHaveCount(0);
  await expect(page.locator(".site-header")).toHaveCount(0);
  await activate(page.getByRole("button", { name: "Commencer", exact: true }));
  await expect(page.locator(".phone-shell")).toBeVisible();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "L’enregistrement local a échoué" }),
  ).toBeVisible();
  await expect(page.locator(".phone-message")).toHaveCount(0);
  await page.evaluate(() => {
    Reflect.set(window, "__unsentFailRunSave", false);
    sessionStorage.setItem("unsent-player-fault-done", "1");
  });
  await activate(
    page.getByRole("button", {
      name: "Réessayer l’enregistrement",
      exact: true,
    }),
  );
  await expect(page.locator(".player-error")).toHaveCount(0);

  await activate(
    page.locator(".phone-app-grid").getByRole("button", { name: /Messages/ }),
  );
  await activate(page.locator(".phone-list").getByRole("button").first());
  await expect(page.locator(".phone-message-history")).toContainText(
    "Le quai est désert.",
  );
  await expect(page.locator(".message-image img")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".message-image img")
        .evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await activate(page.locator(".message-image"));
  await expect(page.getByRole("dialog")).toBeVisible();
  await activate(
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Fermer", exact: true }),
  );
  await expect(
    page.getByRole("button", { name: "Je reste avec toi.", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Je préfère partir.", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await page.screenshot({
    path: test.info().outputPath("player-choice.png"),
    fullPage: true,
  });
  await activate(
    page.getByRole("button", { name: "Je reste avec toi.", exact: true }),
  );
  await expect(page.locator(".phone-state")).toContainText(
    "Fin de cette histoire",
  );
  await expect(
    page
      .locator(".phone-message-history")
      .getByText("Je reste avec toi.", { exact: true }),
  ).toHaveCount(1);
  await page.reload();
  await activate(
    page.getByRole("button", {
      name: "Reprendre la session locale",
      exact: true,
    }),
  );
  await expect(page.locator(".phone-state")).toContainText(
    "Fin de cette histoire",
  );
  await expect(
    page
      .locator(".phone-message-history")
      .getByText("Je reste avec toi.", { exact: true }),
  ).toHaveCount(1);
  await activate(page.getByRole("button", { name: "Retour", exact: true }));
  await activate(page.getByRole("button", { name: "Accueil", exact: true }));
  await activate(
    page
      .locator(".phone-app-grid")
      .getByRole("button", { name: "Contacts", exact: true }),
  );
  await expect(page.locator(".phone-contacts")).toContainText("Emma");
  await activate(page.getByRole("button", { name: "Accueil", exact: true }));
  await activate(
    page
      .locator(".phone-app-grid")
      .getByRole("button", { name: "Réglages", exact: true }),
  );
  await activate(page.getByLabel("Réduire les animations", { exact: true }));
  await expect(
    page.getByLabel("Réduire les animations", { exact: true }),
  ).toBeChecked();
  await page
    .getByRole("combobox", { name: "Taille du texte", exact: true })
    .selectOption("large");
  await expect(page.locator(".phone-shell")).toHaveAttribute(
    "data-text-size",
    "large",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const scripts = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((e) => e.name)
      .filter(
        (n) =>
          n.includes("/_next/static/") && new URL(n).pathname.endsWith(".js"),
      ),
  );
  await test.info().attach("player-script-paths", {
    body: JSON.stringify([...new Set(scripts.map((u) => new URL(u).pathname))]),
    contentType: "application/json",
  });
  const stale = await context.newPage();
  await stale.goto(storyURL + "/player");
  await activate(
    stale.getByRole("button", {
      name: "Reprendre la session locale",
      exact: true,
    }),
  );
  await expect(stale.locator(".phone-shell")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Taille du texte", exact: true })
    .selectOption("normal");
  await activate(stale.getByRole("button", { name: "Accueil", exact: true }));
  await expect(stale.locator(".player-error")).toContainText("autre onglet");
  await stale.close();
  await page
    .getByRole("combobox", { name: "Taille du texte", exact: true })
    .selectOption("large");
  const other = await context.newPage();
  await other.goto(storyURL + `/studio/${sceneId}`);
  await activate(
    other.getByRole("button", { name: "Simulation", exact: true }),
  );
  const dialog = other.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await activate(
    dialog.getByRole("button", {
      name: "Lancer une nouvelle simulation",
      exact: true,
    }),
  );
  await activate(
    dialog.getByRole("button", { name: "Commencer", exact: true }),
  );
  await expect(dialog.locator(".phone-shell")).toBeVisible();
  await other
    .getByRole("combobox", { name: "Vitesse de simulation", exact: true })
    .selectOption("100");
  await activate(
    other.getByRole("button", { name: "Mettre en pause", exact: true }),
  );
  await activate(other.getByText("Débogage", { exact: true }));
  await expect(other.locator(".player-debugger")).toContainText(
    "Variables de test",
  );
  const variable = other.locator(".player-debugger input[name=value]").first();
  await variable.fill("20");
  await activate(
    other.getByRole("button", { name: "Appliquer en simulation", exact: true }),
  );
  await expect(variable).toHaveValue("20");
  await other.screenshot({
    path: test.info().outputPath("studio-player-preview.png"),
    fullPage: true,
  });
  await activate(
    dialog.getByRole("button", { name: "Fermer", exact: true }).first(),
  );
  await other.close();
  await page.reload();
  await activate(
    page.getByRole("button", {
      name: "Reprendre la session locale",
      exact: true,
    }),
  );
  await expect(page.locator(".phone-state")).toContainText(
    "Fin de cette histoire",
  );
  await expect(page.locator(".phone-shell")).toHaveAttribute(
    "data-text-size",
    "large",
  );
  const counts = await page.evaluate(
    () =>
      new Promise<{
        play: number;
        simulation: number;
        sources: number;
        messages: number;
        controlHasMessages: boolean;
      }>((resolve, reject) => {
        const request = indexedDB.open("unsent-player");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction(["runs", "sources", "messages"], "readonly"),
            runs = tx.objectStore("runs").getAll(),
            sources = tx.objectStore("sources").count(),
            messages = tx.objectStore("messages").count();
          tx.oncomplete = () => {
            resolve({
              play: runs.result.filter((r) => r.state.mode === "play").length,
              simulation: runs.result.filter(
                (r) => r.state.mode === "simulation",
              ).length,
              sources: sources.result,
              messages: messages.result,
              controlHasMessages: runs.result.some(
                (r) => "conversations" in r.state,
              ),
            });
            db.close();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
  );
  expect(counts.play).toBe(1);
  expect(counts.simulation).toBe(1);
  expect(counts.sources).toBe(2);
  expect(counts.controlHasMessages).toBe(false);
  expect(counts.messages).toBeGreaterThanOrEqual(3);
  expect(errors).toEqual([]);
  page.off("pageerror", capture);
}
