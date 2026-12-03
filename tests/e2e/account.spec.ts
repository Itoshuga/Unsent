import { activate } from "./activate";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  assertHostedApplication,
  projectRef,
  withHostedProject,
} from "../helpers/hosted-project.mjs";

test.beforeEach(() => assertHostedApplication());

// Admin-generated one-use tokens exercise the real hosted confirmation/recovery
// endpoints without sending emails. SMTP delivery and standard-email PKCE remain
// a separate acceptance check; this test does not claim to verify that provider.
test("confirms a hosted account, preserves a private session and recovers its password without an email provider", async ({
  page,
  context,
}) =>
  withHostedProject(async (stack) => {
    test.setTimeout(180_000);
    stack.trackContext(context);
    const email = `account-${randomUUID()}@example.test`,
      password = `First-${randomUUID()}`,
      newPassword = `Second-${randomUUID()}`;
    const created = await stack.createUser({
      email,
      password,
      email_confirm: false,
      user_metadata: { display_name: "Lectrice de nuit" },
    });
    if (created.error) throw created.error;
    const user = created.data.user!;
    await page.goto("/fr/sign-in");
    const origin = new URL(page.url()).origin;
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await activate(
      page.getByRole("button", { name: "Se connecter", exact: true }),
    );
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Confirmez votre adresse",
    );
    const confirmationLink = await stack.link("signup", user.id, origin);
    await context.addCookies([
      {
        name: `sb-${projectRef}-auth-token`,
        value: `base64-${Buffer.from(JSON.stringify({ stale: true })).toString("base64url")}`,
        url: origin,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto(confirmationLink);
    await expect(page).toHaveURL(/\/fr\/account$/);
    await expect(page.getByLabel("Nom d’affichage")).toHaveValue(
      "Lectrice de nuit",
    );
    await page.getByLabel("Nom d’affichage").fill("Lectrice du matin");
    await activate(
      page.getByRole("button", { name: "Enregistrer", exact: true }),
    );
    await expect(page.getByRole("status")).toContainText(
      "nom a été enregistré",
    );
    await page.reload();
    await expect(page.getByLabel("Nom d’affichage")).toHaveValue(
      "Lectrice du matin",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/fr");
    await expect(
      page.getByRole("link", { name: "Retrouver mes histoires" }).first(),
    ).toHaveAttribute("href", "/fr/stories");
    await expect(
      page.getByRole("link", { name: "Entrer dans l’histoire" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Se connecter", exact: true }),
    ).toHaveCount(0);
    await page.reload();
    await activate(page.getByRole("link", { name: "Mon espace", exact: true }));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await activate(page.getByRole("button", { name: "Se déconnecter" }));
    await expect(page).toHaveURL(/\/fr\/sign-in$/);
    await page.goto(confirmationLink);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "expiré",
    );
    await page.goto("/fr/forgot-password");
    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    const recoveryLink = await stack.link("recovery", user.id, origin);
    await page.goto(recoveryLink);
    await expect(page).toHaveURL(/\/fr\/reset-password$/);
    await page.getByLabel("Nouveau mot de passe").fill(newPassword);
    await activate(
      page.getByRole("button", { name: "Enregistrer le mot de passe" }),
    );
    await expect(page).toHaveURL(/\/fr\/sign-in\?notice=passwordUpdated$/);
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await activate(
      page.getByRole("button", { name: "Se connecter", exact: true }),
    );
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "incorrect",
    );
    await page.getByLabel("Mot de passe", { exact: true }).fill(newPassword);
    await activate(
      page.getByRole("button", { name: "Se connecter", exact: true }),
    );
    await expect(page).toHaveURL(/\/fr\/account$/);
    await activate(page.getByRole("button", { name: "Se déconnecter" }));
    // Finish the sign-out before creating another session on the other host.
    await expect(page).toHaveURL(/\/fr\/sign-in$/);
    const alternate = new URL(origin);
    if (
      alternate.hostname === "localhost" ||
      alternate.hostname === "127.0.0.1"
    ) {
      alternate.hostname =
        alternate.hostname === "localhost" ? "127.0.0.1" : "localhost";
      await page.goto(`${alternate.origin}/fr/account`);
      await expect(page).toHaveURL(`${alternate.origin}/fr/sign-in`);
      await page.getByLabel("Adresse e-mail").fill(email);
      await page.getByLabel("Mot de passe", { exact: true }).fill(newPassword);
      await activate(
        page.getByRole("button", { name: "Se connecter", exact: true }),
      );
      await expect(page).toHaveURL(`${alternate.origin}/fr/account`);
      await expect(page.getByLabel("Nom d’affichage")).toHaveValue(
        "Lectrice du matin",
      );
      await page
        .getByLabel("Nom d’affichage")
        .fill("Lectrice des deux adresses");
      await activate(
        page.getByRole("button", { name: "Enregistrer", exact: true }),
      );
      await expect(page.getByRole("status")).toContainText(
        "nom a été enregistré",
      );
      await page.reload();
      await expect(page.getByLabel("Nom d’affichage")).toHaveValue(
        "Lectrice des deux adresses",
      );
      await activate(page.getByRole("button", { name: "Se déconnecter" }));
      await expect(page).toHaveURL(`${alternate.origin}/fr/sign-in`);
    }
    await page.goto(`${origin}/fr/account`);
    await expect(page).toHaveURL(/\/fr\/sign-in$/);
    await page.goto(recoveryLink);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "expiré",
    );
  }));
