import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { z } from "zod";
import { assertLocalApplication, localStack } from "../helpers/local-stack.mjs";

test.beforeEach(() => assertLocalApplication());

const messagesSchema = z.object({
  messages: z.array(
    z.object({
      ID: z.string(),
      Subject: z.string(),
      To: z.array(z.object({ Address: z.string() })),
    }),
  ),
});

const messageSchema = z.object({ HTML: z.string() });

async function localEmailLink(email: string, subject: string) {
  const stack = localStack();
  let id: string | undefined;
  await expect
    .poll(
      async () => {
        const response = await fetch(`${stack.mailpit}/api/v1/messages`);
        const messages = messagesSchema.parse(await response.json()).messages;
        id = messages.find(
          (message) =>
            message.Subject.toLowerCase().includes(subject.toLowerCase()) &&
            message.To.some((to) => to.Address === email),
        )?.ID;
        return !!id;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  const response = await fetch(`${stack.mailpit}/api/v1/message/${id}`);
  const message = messageSchema.parse(await response.json());
  const href = [...message.HTML.matchAll(/href="([^"]+)"/g)]
    .map((match) => match[1]?.replaceAll("&amp;", "&"))
    .find((value) => value?.includes("/auth/v1/verify"));
  if (
    !href ||
    new URL(href).origin !== stack.url ||
    new URL(href).searchParams.get("redirect_to")?.split("?")[0] !==
      "http://localhost:3000/fr/auth/confirm"
  )
    throw new Error("Expected a local confirmation link.");
  return href;
}

test("registers, confirms email, edits a private profile, signs in and recovers a password", async ({
  page,
}) => {
  const email = `account-${randomUUID()}@example.test`;
  const password = `First-${randomUUID()}`;
  const newPassword = `Second-${randomUUID()}`;
  const stack = localStack();
  try {
    await page.goto("/fr/sign-up");
    await page.getByLabel("Nom d’affichage").fill("Lectrice de nuit");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page.getByRole("status")).toContainText(
      "confirmer votre inscription",
    );
    const confirmationLink = await localEmailLink(email, "Confirm");
    await page.goto("/fr/sign-in");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Confirmez votre adresse",
    );
    await page.goto(confirmationLink);
    await expect(page).toHaveURL(/\/fr\/account$/);
    await expect(page.getByLabel("Nom d’affichage")).toHaveValue(
      "Lectrice de nuit",
    );
    await page.getByLabel("Nom d’affichage").fill("Lectrice du matin");
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "nom a été enregistré",
    );
    await page.reload();
    await expect(page.getByLabel("Nom d’affichage")).toHaveValue(
      "Lectrice du matin",
    );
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
    await expect(
      page.getByRole("link", { name: "Mon espace", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Mon espace", exact: true }).click();
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/fr\/sign-in$/);
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await expect(page).toHaveURL(/\/fr\/account$/);
    await page.goto("/fr/forgot-password");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir le lien" }).click();
    await expect(page.getByRole("status")).toContainText(
      "lien de récupération",
    );
    const recoveryLink = await localEmailLink(email, "Reset");
    await page.goto(recoveryLink);
    await expect(page).toHaveURL(/\/fr\/reset-password$/);
    await page.getByLabel("Nouveau mot de passe").fill(newPassword);
    await page
      .getByRole("button", { name: "Enregistrer le mot de passe" })
      .click();
    await expect(page).toHaveURL(/\/fr\/sign-in\?notice=passwordUpdated$/);
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "incorrect",
    );
    await page.getByLabel("Mot de passe", { exact: true }).fill(newPassword);
    await page
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await expect(page).toHaveURL(/\/fr\/account$/);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.goto("/fr/account");
    await expect(page).toHaveURL(/\/fr\/sign-in$/);
    await page.goto(recoveryLink);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "expiré",
    );
  } finally {
    const result = await stack.admin.auth.admin.listUsers({ perPage: 1000 });
    const user = result.data.users.find(
      (candidate) => candidate.email === email,
    );
    if (user) {
      const { error } = await stack.admin.auth.admin.deleteUser(user.id);
      if (error) throw error;
    }
  }
});

for (const scenario of [
  "invalid previous session",
  "missing browser context",
] as const) {
  test(`confirms an email with ${scenario} without losing access to the account`, async ({
    page,
    context,
  }) => {
    const stack = localStack();
    const email = `confirmation-${randomUUID()}@example.test`;
    const password = `Check-${randomUUID()}`;
    try {
      await page.goto("/fr/sign-up");
      await page.getByLabel("Nom d’affichage").fill("Confirmation test");
      await page.getByLabel("Adresse e-mail").fill(email);
      await page.getByLabel("Mot de passe", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Créer mon compte" }).click();
      await expect(page.getByRole("status")).toContainText(
        "confirmer votre inscription",
      );
      const link = await localEmailLink(email, "Confirm");
      if (scenario === "invalid previous session") {
        const projectNamespace = new URL(stack.url).hostname.split(".")[0];
        await context.addCookies([
          {
            name: `sb-${projectNamespace}-auth-token`,
            value: `base64-${Buffer.from(JSON.stringify({ stale: true })).toString("base64url")}`,
            domain: "localhost",
            path: "/",
            httpOnly: true,
            sameSite: "Lax",
          },
        ]);
      } else {
        await context.clearCookies();
      }
      await page.goto(link);
      if (scenario === "missing browser context") {
        await expect(page).toHaveURL(
          /\/fr\/sign-in\?notice=confirmationSignIn$/,
        );
        await expect(page.getByRole("status")).toContainText(
          "connexion automatique",
        );
        await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
        // The confirmation return did not grant a session. Only password sign-in
        // can open this account when its browser verifier is unavailable.
        await page.goto("/fr/account");
        await expect(page).toHaveURL(/\/fr\/sign-in$/);
        await page.getByLabel("Adresse e-mail").fill(email);
        await page.getByLabel("Mot de passe", { exact: true }).fill(password);
        await page
          .getByRole("button", { name: "Se connecter", exact: true })
          .click();
      }
      await expect(page).toHaveURL(/\/fr\/account$/);
      await expect(page.getByLabel("Nom d’affichage")).toHaveValue(
        "Confirmation test",
      );
      await page.getByRole("button", { name: "Se déconnecter" }).click();
    } finally {
      const result = await stack.admin.auth.admin.listUsers({ perPage: 1000 });
      const user = result.data.users.find(
        (candidate) => candidate.email === email,
      );
      if (user) {
        const { error } = await stack.admin.auth.admin.deleteUser(user.id);
        if (error) throw error;
      }
    }
  });
}
