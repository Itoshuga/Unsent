import { randomUUID } from "node:crypto";
import {
  expect,
  test,
  devices,
  type BrowserContext,
  type Page,
  type Route,
} from "@playwright/test";
import sharp from "sharp";
import { z } from "zod";
import { draftSchema } from "../../src/domains/stories/model/schema";
import { detailSchema } from "../../src/domains/community/model/contracts";
import { activate, check } from "./activate";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";
import { enrollFixture } from "../helpers/community-fixture.mjs";
import {
  publicationFixture,
  removePublicationFixtures,
} from "../helpers/publication-fixture.mjs";
async function login(page: Page, email: string, password: string) {
  await page.goto("/fr/sign-in");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await activate(
    page.getByRole("button", { name: "Se connecter", exact: true }),
  );
  await expect(page).toHaveURL(/\/fr\/account$/);
}
async function capture(page: Page, name: string) {
  const originalViewport = page.viewportSize();
  if (process.env.UNSENT_VISUAL_REVIEW === "1") {
    for (const width of [320, 375, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(
          () =>
            page.evaluate(
              () =>
                Math.max(
                  document.documentElement.scrollWidth,
                  document.body.scrollWidth,
                ) <= innerWidth,
            ),
          { message: `${name}: no horizontal page overflow at ${width}px` },
        )
        .toBe(true);
      if (width === 320 || width === 1440) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
          path: test.info().outputPath(`${name}-${width}.png`),
          fullPage: true,
          animations: "disabled",
        });
      }
    }
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: test.info().outputPath(`${name}-dark.png`),
      fullPage: true,
      animations: "disabled",
    });
    if (name === "catalogue") {
      const original = page.url(),
        english = new URL(original);
      english.pathname = english.pathname.replace(/^\/fr\//, "/en/");
      await page.goto(english.href);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator(".community-story-grid")).toBeVisible();
      await page.screenshot({
        path: test.info().outputPath("catalogue-en-dark.png"),
        fullPage: true,
        animations: "disabled",
      });
      await page.goto(original);
      await expect(page.locator(".community-story-grid")).toBeVisible();
    }
    await page.emulateMedia({
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    if (originalViewport) await page.setViewportSize(originalViewport);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: test.info().outputPath(`${name}.png`),
    fullPage: true,
    animations: "disabled",
  });
}
test.beforeEach(() => assertHostedApplication());
test("enrolls a closed community, publishes a creator identity, discovers a real release, rates after playing and restores the library", async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  test.setTimeout(240000);
  const applicationURL = z.url().parse(baseURL);
  const mobileContext = test.info().project.use.isMobile
    ? {
        isMobile: true,
        userAgent: devices["iPhone SE"]!.userAgent,
        deviceScaleFactor: devices["iPhone SE"]!.deviceScaleFactor,
      }
    : {};
  const contexts: BrowserContext[] = [];
  try {
    await withHostedProject(async (stack) => {
      stack.trackContext(context);
      const owners: string[] = [],
        accounts: { email: string; password: string }[] = [];
      for (let i = 0; i < 3; i++) {
        const account = {
            email: `community-ui-${randomUUID()}@example.test`,
            password: `Community-${randomUUID()}`,
          },
          created = await stack.createUser({ ...account, email_confirm: true });
        expect(created.error).toBeNull();
        owners.push(created.data.user!.id);
        accounts.push(account);
      }
      const author = accounts[0]!,
        reader = accounts[1]!,
        outsider = accounts[2]!,
        authorId = owners[0]!,
        readerId = owners[1]!;
      try {
        await enrollFixture(stack, authorId);
        await enrollFixture(stack, readerId);
        const authorClient = stack.client();
        expect(
          (await authorClient.auth.signInWithPassword(author)).error,
        ).toBeNull();
        await login(page, author.email, author.password);
        const original = await publicationFixture(
          authorClient,
          `Minuit ${randomUUID().slice(0, 8)}`,
        );
        const draft = await (async () => {
          const image = await sharp({
            create: {
              width: 240,
              height: 160,
              channels: 3,
              background: "#597f68",
            },
          })
            .png()
            .toBuffer();
          const uploaded = await context.request.post(
            `/fr/stories/${original.storyId}/assets/upload`,
            {
              headers: { Origin: new URL(page.url()).origin },
              multipart: {
                label: "Aube",
                altText: "Un aplat vert original de recette",
                rightsBasis: "original",
                source: "",
                commandId: randomUUID(),
                revision: String(original.revision),
                file: {
                  name: "dawn.png",
                  mimeType: "image/png",
                  buffer: image,
                },
              },
            },
          );
          expect(uploaded.ok()).toBe(true);
          const loaded = await authorClient.rpc("load_story_draft", {
            p_story_id: original.storyId,
          });
          expect(loaded.error).toBeNull();
          const current = loaded.data;
          const saved = await authorClient.rpc("save_story_draft", {
            p_story_id: original.storyId,
            p_command_id: randomUUID(),
            p_expected_revision: current.revision,
            p_patch: {
              metadata: {
                ...current.metadata,
                coverAssetId: current.assets[0].id,
              },
            },
            p_create: false,
          });
          expect(saved.error).toBeNull();
          const final = await authorClient.rpc("load_story_draft", {
            p_story_id: original.storyId,
          });
          expect(final.error).toBeNull();
          return draftSchema.parse(final.data);
        })();
        const published = await context.request.post(
          `/fr/stories/${draft.storyId}/publication/api`,
          {
            headers: { Origin: new URL(page.url()).origin },
            data: {
              commandId: randomUUID(),
              revision: draft.revision,
              chapters: draft.chapters.map((c) => c.id),
              continuations: {},
              visibility: "unlisted",
              validateOnly: false,
            },
          },
        );
        expect(published.ok()).toBe(true);
        const releaseId = z
          .object({ releaseId: z.uuid() })
          .parse(await published.json()).releaseId;
        const title = draft.metadata.title,
          handle = `noa_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
        // A server-rendered controlled field must wait for its handlers. Hold
        // scripts to exercise a cold, slow load instead of relying on fast CI.
        let releaseScripts!: () => void;
        const scriptsReady = new Promise<void>((resolve) => {
          releaseScripts = resolve;
        });
        const holdScripts = async (route: Route) => {
          await scriptsReady;
          await route.continue();
        };
        await page.route("**/_next/static/chunks/*.js", holdScripts);
        try {
          await page.goto("/fr/community/settings", { waitUntil: "commit" });
          await expect(
            page.getByLabel("Pseudonyme unique", { exact: true }),
          ).toBeDisabled();
          await expect(
            page.getByRole("button", { name: "Enregistrer mon profil" }),
          ).toBeDisabled();
        } finally {
          releaseScripts();
        }
        await expect(
          page.getByLabel("Pseudonyme unique", { exact: true }),
        ).toBeEnabled();
        await page.unroute("**/_next/static/chunks/*.js", holdScripts);
        await page
          .getByLabel("Pseudonyme unique", { exact: true })
          .fill(handle);
        await page
          .getByLabel("Nom affiché", { exact: true })
          .fill("Noa, auteur");
        await page
          .getByRole("textbox", { name: "Biographie", exact: true })
          .fill("Des histoires originales, au fil des messages.");
        await check(
          page.getByLabel(
            "Rendre mon profil visible aux membres de la recette",
          ),
        );
        await expect(
          page.getByLabel("Pseudonyme unique", { exact: true }),
        ).toHaveValue(handle);
        let lost = false;
        await page.route("**/community/api", async (route) => {
          if (
            !lost &&
            route.request().method() === "POST" &&
            route.request().postDataJSON().kind === "profile"
          ) {
            lost = true;
            await route.fetch();
            await route.abort("failed");
          } else await route.continue();
        });
        await activate(
          page.getByRole("button", {
            name: "Enregistrer mon profil",
            exact: true,
          }),
        );
        await expect.poll(() => lost).toBe(true);
        await expect(
          page.locator(".community-shell").getByRole("alert"),
        ).toContainText("Votre saisie est conservée");
        await page.unroute("**/community/api");
        await activate(
          page.getByRole("button", {
            name: "Enregistrer mon profil",
            exact: true,
          }),
        );
        await expect(page.getByRole("status")).toContainText(
          "Modification enregistrée",
        );
        expect(
          (
            await stack.admin
              .from("community_profiles")
              .select("revision")
              .eq("user_id", authorId)
              .single()
          ).data!.revision,
        ).toBe(1);
        await expect(page.locator(".account-menu summary")).toHaveText(
          `@${handle}`,
        );
        const listing = page.locator(".community-listing-form");
        await listing
          .getByLabel("Durée estimée en minutes (facultatif)")
          .fill("12");
        await expect(
          listing.getByLabel("Présenter cette histoire dans le catalogue"),
        ).toBeEnabled();
        await check(
          listing.getByLabel("Présenter cette histoire dans le catalogue"),
        );
        await activate(
          listing.getByRole("button", {
            name: "Enregistrer la présentation",
            exact: true,
          }),
        );
        await expect(page.getByRole("status")).toContainText(
          "Modification enregistrée",
        );
        await expect
          .poll(
            async () =>
              (
                await stack.admin
                  .from("community_listings")
                  .select("enabled")
                  .eq("story_id", draft.storyId)
                  .single()
              ).data?.enabled,
          )
          .toBe(true);
        await capture(page, "settings");
        const otherContext = await browser.newContext({
          baseURL: applicationURL,
          viewport: page.viewportSize() ?? { width: 1280, height: 800 },
          hasTouch: true,
          ...mobileContext,
        });
        contexts.push(otherContext);
        stack.trackContext(otherContext);
        const other = await otherContext.newPage();
        await login(other, reader.email, reader.password);
        await other.goto(`/fr/community?q=${encodeURIComponent(title)}`);
        await expect(
          other.getByRole("heading", { name: title, exact: true }),
        ).toBeVisible();
        const image = other.getByRole("img", { name: title, exact: true });
        await expect
          .poll(() =>
            image.evaluate(
              (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
            ),
          )
          .toBe(true);
        await capture(other, "catalogue");
        await activate(
          other.getByRole("link").filter({
            has: other.getByRole("heading", { name: title, exact: true }),
          }),
        );
        await expect(other.getByRole("heading", { level: 1 })).toHaveText(
          title,
        );
        await expect(
          other.getByText(
            "Vous pourrez noter cette histoire après avoir commencé une partie.",
          ),
        ).toBeVisible();
        await activate(
          other.getByRole("button", {
            name: "Ajouter aux favoris",
            exact: true,
          }),
        );
        await expect(
          other.getByRole("button", {
            name: "Retirer des favoris",
            exact: true,
          }),
        ).toBeVisible();
        await activate(
          other.getByRole("button", {
            name: "Garder pour plus tard",
            exact: true,
          }),
        );
        await expect(
          other.getByRole("button", {
            name: "Retirer de la liste à lire",
            exact: true,
          }),
        ).toBeVisible();
        await activate(
          other.getByRole("link", {
            name: "Commencer l’histoire",
            exact: true,
          }),
        );
        await activate(
          other.getByRole("button", {
            name: "Commencer une nouvelle partie",
            exact: true,
          }),
        );
        await activate(
          other
            .locator(".phone-app-grid")
            .getByRole("button", { name: /Messages/ }),
        );
        await activate(
          other
            .locator(".phone-list")
            .getByRole("button", { name: /Noa.*Tu es encore là/ }),
        );
        await expect(
          other.getByText("Tu es encore là ?", { exact: true }),
        ).toBeVisible();
        await expect(
          other.getByRole("button", { name: "Je suis là.", exact: true }),
        ).toBeVisible();
        // Leave the Player only after its last outbox batch is acknowledged;
        // a slow write must not race fixture deletion during teardown.
        await expect(other.locator('[data-sync-status="synced"]')).toBeVisible({
          timeout: 15_000,
        });
        await expect
          .poll(
            async () =>
              detailSchema.parse(
                (
                  await stack.admin.rpc("read_community", {
                    p_actor: readerId,
                    p_request: { kind: "detail", storyId: draft.storyId },
                  })
                ).data,
              ).hasPlayed,
          )
          .toBe(true);
        await other.goto(`/fr/community/stories/${draft.storyId}`);
        await other
          .getByLabel("Votre évaluation", { exact: true })
          .selectOption("5");
        await activate(
          other.getByRole("button", {
            name: "Enregistrer ma note",
            exact: true,
          }),
        );
        await expect(other.locator(".community-story-stats")).toContainText(
          "5 / 5",
        );
        await capture(other, "story");
        await activate(
          other.getByRole("link", { name: "par Noa, auteur", exact: true }),
        );
        await expect(other.getByRole("heading", { level: 1 })).toHaveText(
          "Noa, auteur",
        );
        await expect(
          other.getByText("Des histoires originales, au fil des messages."),
        ).toBeVisible();
        await other.goto("/fr/community/library?filter=favorites");
        await expect(
          other.getByRole("heading", { name: title, exact: true }),
        ).toBeVisible();
        await expect(
          other.getByRole("link", { name: "Reprendre ma partie", exact: true }),
        ).toBeVisible();
        await other.reload();
        await expect(
          other.getByRole("heading", { name: title, exact: true }),
        ).toBeVisible();
        await capture(other, "library");
        const cross = await otherContext.request.post("/fr/community/api", {
          headers: { Origin: new URL(other.url()).origin },
          data: {
            kind: "listing",
            commandId: randomUUID(),
            revision: 0,
            storyId: draft.storyId,
            releaseId,
            completion: "ongoing",
            durationMinutes: null,
            enabled: true,
          },
        });
        expect(cross.status()).toBe(403);
        const forged = await otherContext.request.post("/fr/community/api", {
          headers: { Origin: "https://example.test" },
          data: {
            kind: "shelf",
            commandId: randomUUID(),
            storyId: draft.storyId,
            field: "favorite",
            value: false,
          },
        });
        expect(forged.status()).toBe(403);
        const oversized = await otherContext.request.post("/fr/community/api", {
          headers: { Origin: new URL(other.url()).origin },
          data: {
            kind: "profile",
            commandId: randomUUID(),
            revision: 0,
            handle: "reader",
            displayName: "Reader",
            biography: "x".repeat(17000),
            enabled: true,
          },
        });
        expect(oversized.status()).toBe(413);
        await page.goto("/fr/community/settings");
        const stale = await stack.admin.rpc("write_community", {
          p_actor: authorId,
          p_request: {
            kind: "profile",
            commandId: randomUUID(),
            revision: 1,
            handle,
            displayName: "Noa, auteur",
            biography: "Biographie mise à jour dans une autre session.",
            enabled: true,
          },
        });
        expect(stale.error).toBeNull();
        await page
          .getByRole("textbox", { name: "Biographie", exact: true })
          .fill("Mon texte reste ici malgré le conflit.");
        await activate(
          page.getByRole("button", {
            name: "Enregistrer mon profil",
            exact: true,
          }),
        );
        await expect(
          page.locator(".community-shell").getByRole("alert"),
        ).toContainText("Une autre modification");
        await expect(
          page.getByRole("textbox", { name: "Biographie", exact: true }),
        ).toHaveValue("Mon texte reste ici malgré le conflit.");
        await page.reload();
        await activate(
          page.getByLabel(
            "Rendre mon profil visible aux membres de la recette",
          ),
        );
        await activate(
          page.getByRole("button", {
            name: "Enregistrer mon profil",
            exact: true,
          }),
        );
        await expect(page.getByRole("status")).toContainText(
          "Modification enregistrée",
        );
        await other.goto(`/fr/community?q=${encodeURIComponent(title)}`);
        await expect(
          other.getByRole("heading", { name: title, exact: true }),
        ).toHaveCount(0);
        const gate = await browser.newContext({
          baseURL: applicationURL,
          viewport: page.viewportSize() ?? { width: 1280, height: 800 },
          hasTouch: true,
          ...mobileContext,
        });
        contexts.push(gate);
        stack.trackContext(gate);
        const guest = await gate.newPage();
        await login(guest, outsider.email, outsider.password);
        await guest.goto("/fr/community");
        await expect(
          guest.getByRole("heading", {
            name: "La communauté est en recette fermée",
          }),
        ).toBeVisible();
        const denied = await gate.request.post("/fr/community/api", {
          headers: { Origin: new URL(guest.url()).origin },
          data: {
            kind: "profile",
            commandId: randomUUID(),
            revision: 0,
            handle: "not_enrolled",
            displayName: "Uninvited",
            biography: "",
            enabled: true,
          },
        });
        expect(denied.status()).toBe(403);
        await other.close();
        await guest.close();
      } finally {
        await removePublicationFixtures(stack, owners);
      }
    });
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});
