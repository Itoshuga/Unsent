import { activate, check } from "./activate";
import { expect, test } from "@playwright/test";

test("translates navigation, protects account access and adapts to narrow screens", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Tout commence par un message.",
  );
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: "Entrer dans l’histoire" })
      .first(),
  ).toHaveAttribute("href", "/fr/sign-up");
  await activate(page.getByRole("link", { name: "Découvrir le projet" }));
  await expect(
    page.getByRole("heading", { name: "Un téléphone. Mille vies possibles." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await activate(page.locator(".language-switcher summary"));
  await activate(page.getByRole("link", { name: "English", exact: true }));
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "It all starts with a message.",
  );
  await page.goto("/en/account");
  await expect(page).toHaveURL(/\/en\/sign-in$/);
  await expect(page.getByLabel("Email address")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.goto(
    "/en/auth/confirm?token_hash=invalid&type=signup&next=https://example.com",
  );
  await expect(page).toHaveURL(/\/en\/sign-in\?notice=expired$/);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "expired",
  );
});

test("saves device preferences durably and rolls back an interrupted IndexedDB transaction", async ({
  page,
}) => {
  await page.goto("/fr/preferences");
  await expect(
    page.getByRole("radio", { name: "Sombre", exact: true }),
  ).toBeEnabled();
  await check(page.getByRole("radio", { name: "Sombre", exact: true }));
  await check(page.getByRole("checkbox", { name: "Réduire les animations" }));
  await activate(
    page.getByRole("button", { name: "Enregistrer", exact: true }),
  );
  await expect(page.getByRole("status")).toHaveText(
    "Préférences enregistrées sur cet appareil.",
  );
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const revision = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("unsent-device", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const before = await new Promise<{ revision: number }>(
      (resolve, reject) => {
        const request = db
          .transaction("settings")
          .objectStore("settings")
          .get("device");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      },
    );
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("settings", "readwrite");
      transaction.onabort = () => resolve();
      transaction.oncomplete = () =>
        reject(new Error("Interrupted transaction unexpectedly committed"));
      const write = transaction.objectStore("settings").put(
        {
          schemaVersion: 1,
          revision: 999,
          value: { theme: "light", reduceMotion: false },
        },
        "device",
      );
      write.onsuccess = () => transaction.abort();
    });
    const after = await new Promise<{ revision: number }>((resolve, reject) => {
      const request = db
        .transaction("settings")
        .objectStore("settings")
        .get("device");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return { before: before.revision, after: after.revision };
  });
  expect(revision.after).toBe(revision.before);
  await page.reload();
  await expect(
    page.getByRole("radio", { name: "Sombre", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Réduire les animations" }),
  ).toBeChecked();
  await page.goto("/fr");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".home-hero video")).not.toHaveAttribute("src");
  await expect(
    page.getByRole("link", { name: "Entrer dans l’histoire", exact: true }),
  ).toBeVisible();
  const toggle = page.locator(".header-theme-toggle");
  await expect(toggle).toHaveAccessibleName(/Thème: Sombre/);
  for (const [theme, name] of [
    ["system", "Suivre l’appareil"],
    ["light", "Clair"],
    ["dark", "Sombre"],
  ] as const) {
    await activate(toggle);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(toggle).toHaveAccessibleName(new RegExp(`Thème: ${name}`));
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  }
  await page.goto("/fr/preferences");
  await expect(
    page.getByRole("radio", { name: "Sombre", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Réduire les animations" }),
  ).toBeChecked();
});

test("keeps concurrent preference edits from silently overwriting one another", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await Promise.all([
    page.goto("/en/preferences"),
    other.goto("/en/preferences"),
  ]);
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeEnabled();
  await expect(
    other.getByRole("button", { name: "Save changes" }),
  ).toBeEnabled();
  await check(page.getByRole("radio", { name: "Dark", exact: true }));
  await activate(page.getByRole("button", { name: "Save changes" }));
  await expect(page.getByRole("status")).toContainText("saved");
  await check(other.getByRole("radio", { name: "Light", exact: true }));
  await activate(other.getByRole("button", { name: "Save changes" }));
  await expect(other.getByRole("main").getByRole("alert")).toContainText(
    "another tab",
  );
  await other.reload();
  await expect(
    other.getByRole("radio", { name: "Dark", exact: true }),
  ).toBeChecked();
});

test("keeps pending motion edits when the header changes the theme", async ({
  page,
}) => {
  await page.goto("/fr/preferences");
  const motion = page.getByRole("checkbox", { name: "Réduire les animations" });
  await check(motion);
  await activate(page.locator(".header-theme-toggle"));
  await expect(
    page.getByRole("radio", { name: "Clair", exact: true }),
  ).toBeChecked();
  await expect(motion).toBeChecked();
  await activate(
    page.getByRole("button", { name: "Enregistrer", exact: true }),
  );
  await expect(page.getByRole("status")).toContainText("enregistrées");
  await page.reload();
  await expect(motion).toBeChecked();
});

test("reports unavailable local storage without claiming to have saved", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new DOMException("Unavailable", "SecurityError");
      },
    });
  });
  await page.goto("/en/preferences");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "have not been saved",
  );
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeDisabled();
});

test("keeps the sign-in form usable when an upstream response is HTML instead of JSON", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  let intercepted = 0;
  await page.route("**/auth/sign-in", async (route) => {
    intercepted++;
    await route.fulfill({
      status: 502,
      contentType: "text/html",
      body: "<!doctype html><title>Temporary upstream failure</title>",
    });
  });
  await page.goto("/fr/sign-in");
  await page.getByLabel("Adresse e-mail").fill("transport-check@example.test");
  await page
    .getByLabel("Mot de passe", { exact: true })
    .fill("Dummy-password-only-123");
  await activate(
    page.getByRole("button", { name: "Se connecter", exact: true }),
  );
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "momentanément indisponible",
  );
  await expect(page.getByLabel("Adresse e-mail")).toHaveValue(
    "transport-check@example.test",
  );
  await expect(
    page.getByRole("button", { name: "Se connecter", exact: true }),
  ).toBeEnabled();
  expect(intercepted).toBe(1);
  expect(errors).toEqual([]);
});
