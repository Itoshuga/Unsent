import { expect, test } from "@playwright/test";
import { activate } from "./activate";

test("moves between account forms and reveals the password on demand", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/fr/sign-in");
  const main = page.getByRole("main");
  await expect(page).toHaveTitle("Connexion · Unsent");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Connexion");
  await page.screenshot({
    path: testInfo.outputPath("connexion.png"),
    fullPage: true,
  });

  await activate(main.getByRole("link", { name: "Mot de passe oublié ?" }));
  await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
  await activate(main.getByRole("link", { name: "Retour à la connexion" }));
  await activate(main.getByRole("link", { name: "Créer un compte" }));
  await expect(page).toHaveTitle("Inscription · Unsent");
  const password = page.getByLabel("Mot de passe", { exact: true });
  await expect(password).toHaveAttribute("autocomplete", "new-password");
  await expect(password).toHaveAccessibleDescription("12 caractères minimum.");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({
    path: testInfo.outputPath("inscription.png"),
    fullPage: true,
  });
  await password.fill("Example-password-123");
  await activate(
    main.getByRole("button", { name: "Afficher le mot de passe" }),
  );
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("Example-password-123");
  await activate(main.getByRole("button", { name: "Masquer le mot de passe" }));
  await expect(password).toHaveAttribute("type", "password");
  await activate(main.getByRole("link", { name: "Se connecter" }));
  await expect(password).toHaveValue("");
  await expect(password).toHaveAttribute("autocomplete", "current-password");
});

test("shows the registration confirmation and allows correcting the address at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route("**/en/auth/sign-up", (route) =>
    route.fulfill({ json: { status: "success", message: "checkEmail" } }),
  );
  await page.goto("/en/sign-up");
  const main = page.getByRole("main");
  await page.getByLabel("Display name").fill("Reader");
  await page.getByLabel("Email address").fill("reader@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("Example-password-123");
  await activate(main.getByRole("button", { name: "Create my account" }));
  const confirmation = main.getByRole("status");
  await expect(confirmation).toBeFocused();
  await expect(confirmation).toContainText("reader@example.test");
  await expect(confirmation).toContainText("open the link");
  await expect(
    main.getByRole("button", { name: "Create my account" }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await activate(
    main.getByRole("link", { name: "Use a different email address" }),
  );
  await expect(page.getByLabel("Email address")).toHaveValue("");
  await expect(
    main.getByRole("button", { name: "Create my account" }),
  ).toBeVisible();
});
