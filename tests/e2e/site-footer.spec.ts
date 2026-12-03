import { expect, test } from "@playwright/test";
import { activate } from "./activate";

test("navigates the public site through a localized footer and returns to the header", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fr");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toHaveCount(1);
  await expect(
    footer.getByRole("navigation", { name: "Liens de pied de page" }),
  ).toBeVisible();
  await expect(footer.getByRole("link", { name: "Mes histoires" })).toHaveCount(
    0,
  );
  await activate(footer.getByRole("link", { name: "Connexion" }));
  await expect(page).toHaveURL(/\/fr\/sign-in$/);
  await activate(footer.getByRole("link", { name: "Inscription" }));
  await expect(page).toHaveURL(/\/fr\/sign-up$/);
  await footer.screenshot({ path: testInfo.outputPath("footer.png") });
  await activate(footer.getByRole("link", { name: "Haut de page" }));
  await expect(page.getByRole("banner")).toBeInViewport();
  await expect(page.getByRole("banner")).toBeFocused();
  await activate(footer.getByRole("link", { name: "Le concept" }));
  await expect(page).toHaveURL(/\/fr#univers$/);
  await expect(page.locator("#univers")).toBeInViewport();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/preferences");
  const navigation = footer.getByRole("navigation", { name: "Footer links" });
  await expect(
    navigation.getByRole("link", { name: "Create an account" }),
  ).toHaveAttribute("href", "/en/sign-up");
  await expect(
    navigation.getByRole("link", { name: "The project" }),
  ).toHaveAttribute("href", "/en#projet");
  await footer.screenshot({
    path: testInfo.outputPath("footer-narrow-dark.png"),
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
