import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import sharp from "sharp";
import { activate } from "./activate";
import {
  assertHostedApplication,
  withHostedProject,
} from "../helpers/hosted-project.mjs";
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
test.beforeEach(() => assertHostedApplication());
test("publishes a pinned version, restores another device, preserves divergent offline choices and continues new chapters explicitly", async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  const contexts: BrowserContext[] = [];
  try {
    await withHostedProject(async (stack) => {
      test.setTimeout(240000);
      stack.trackContext(context);
      const ownerIds: string[] = [];
      const accounts = [];
      for (let i = 0; i < 2; i++) {
        const email = `reader-${randomUUID()}@example.test`,
          password = `Reader-${randomUUID()}`,
          created = await stack.createUser({
            email,
            password,
            email_confirm: true,
          });
        expect(created.error).toBeNull();
        ownerIds.push(created.data.user!.id);
        accounts.push({ email, password });
      }
      const [author, reader] = accounts as [
        { email: string; password: string },
        { email: string; password: string },
      ];
      try {
        const authorClient = stack.client();
        expect(
          (await authorClient.auth.signInWithPassword(author)).error,
        ).toBeNull();
        let draft = await publicationFixture(authorClient);
        await login(page, author.email, author.password);
        // The public link must not expose the author's original private image endpoint.
        const image = await sharp({
          create: { width: 40, height: 30, channels: 3, background: "#c3ec98" },
        })
          .png()
          .toBuffer();
        const upload = await context.request.post(
          `/fr/stories/${draft.storyId}/assets/upload`,
          {
            headers: { Origin: new URL(page.url()).origin },
            multipart: {
              label: "Aube",
              altText: "Un aplat vert clair",
              rightsBasis: "original",
              source: "",
              commandId: randomUUID(),
              revision: String(draft.revision),
              file: { name: "dawn.png", mimeType: "image/png", buffer: image },
            },
          },
        );
        expect(upload.ok()).toBe(true);
        const refreshed = await authorClient.rpc("load_story_draft", {
          p_story_id: draft.storyId,
        });
        expect(refreshed.error).toBeNull();
        draft = refreshed.data;
        await page.goto(`/fr/stories/${draft.storyId}/publication`);
        await page
          .getByRole("combobox", { name: "Accès à cette version", exact: true })
          .first()
          .selectOption("unlisted");
        await activate(
          page.getByRole("button", {
            name: "Vérifier cette version",
            exact: true,
          }),
        );
        await expect(page.getByRole("status")).toContainText(
          "peut être publiée",
        );
        const publishRequest = page.waitForRequest(
          (request) =>
            request.url().endsWith("/publication/api") &&
            request.method() === "POST" &&
            request.postDataJSON().validateOnly === false,
        );
        await activate(
          page.getByRole("button", {
            name: "Publier cette version",
            exact: true,
          }),
        );
        await expect(page.getByRole("status")).toContainText("Version publiée");
        await page.screenshot({
          path: test.info().outputPath("publication.png"),
          fullPage: true,
        });
        const releaseLink = page
          .getByRole("link", { name: "Ouvrir cette version", exact: true })
          .first();
        await expect(releaseLink).toBeVisible();
        const releasePath = (await releaseLink.getAttribute("href"))!,
          releaseId = releasePath.split("/").at(-1)!;
        const intent = (await publishRequest).postDataJSON();
        const replay = await context.request.post(
          `/fr/stories/${draft.storyId}/publication/api`,
          { headers: { Origin: new URL(page.url()).origin }, data: intent },
        );
        expect(replay.ok()).toBe(true);
        expect((await replay.json()).releaseId).toBe(releaseId);
        const reused = await context.request.post(
          `/fr/stories/${draft.storyId}/publication/api`,
          {
            headers: { Origin: new URL(page.url()).origin },
            data: { ...intent, visibility: "private" },
          },
        );
        expect(reused.status()).toBe(409);
        const imageId = draft.assets[0]!.id;
        const forbidden = await context.request.post(
          `/fr/stories/${draft.storyId}/publication/api`,
          { headers: { Origin: "https://example.test" }, data: {} },
        );
        expect(forbidden.status()).toBe(403);

        const removal = await authorClient.rpc("prepare_story_asset_removal", {
          p_story_id: draft.storyId,
          p_asset_id: imageId,
          p_command_id: randomUUID(),
          p_expected_revision: draft.revision,
        });
        expect(removal.error?.message).toBe("asset_published");
        const actorContext = await browser.newContext({
          ...(baseURL ? { baseURL } : {}),
          hasTouch: true,
          viewport: { width: 375, height: 812 },
        });
        contexts.push(actorContext);
        stack.trackContext(actorContext);
        await actorContext.addInitScript(() => {
          const original = IDBObjectStore.prototype.add;
          IDBObjectStore.prototype.add = function (value, ...keys) {
            if (
              this.name === "outbox" &&
              value?.control?.state?.revision > 0 &&
              !sessionStorage.getItem("phase6-fault-done")
            ) {
              sessionStorage.setItem("phase6-fault-done", "1");
              throw new DOMException(
                "Injected outbox failure",
                "QuotaExceededError",
              );
            }
            return original.call(this, value, ...keys);
          };
        });
        const first = await actorContext.newPage();
        await login(first, reader.email, reader.password);
        // A v1 database from the previous release upgrades without a reset.
        await first.evaluate(
          () =>
            new Promise<void>((resolve, reject) => {
              const request = indexedDB.open("unsent-player", 1);
              request.onupgradeneeded = () => {
                const db = request.result;
                db.createObjectStore("sources");
                const runs = db.createObjectStore("runs", { keyPath: "key" });
                runs.createIndex("owner", "ownerId");
                const messages = db.createObjectStore("messages", {
                  keyPath: ["key", "message.sequence"],
                });
                messages.createIndex("run", "key");
              };
              request.onsuccess = () => {
                request.result.close();
                resolve();
              };
              request.onerror = () => reject(request.error);
            }),
        );
        let lostBatch: string | null = null;
        await first.route("**/fr/progression/api", async (route) => {
          const request = route.request();
          if (request.method() === "POST") {
            const body = request.postDataJSON();
            if (body.control?.state?.revision > 0 && !lostBatch) {
              const committed = await route.fetch();
              expect(committed.ok()).toBe(true);
              lostBatch = body.id;
              await route.abort("failed");
              return;
            }
          }
          await route.continue();
        });
        await first.goto(releasePath);
        await expect(first.locator(".site-footer")).toHaveCount(0);
        await first
          .getByRole("button", {
            name: "Commencer une nouvelle partie",
            exact: true,
          })
          .tap();
        await expect(first.locator(".player-error")).toBeVisible();
        await expect(first.locator(".phone-message")).toHaveCount(0);
        await first
          .getByRole("button", {
            name: "Réessayer l’enregistrement",
            exact: true,
          })
          .tap();
        await expect(first.locator(".player-error")).toHaveCount(0);
        await expect(first.locator('[data-sync-status="synced"]')).toBeVisible({
          timeout: 30000,
        });
        await expect(
          first.getByRole("button", { name: /Messages/ }),
        ).toBeVisible();
        const assetResponse = await actorContext.request.get(
          `/fr/releases/${releaseId}/assets/${imageId}?variant=image`,
        );
        expect(assetResponse.ok()).toBe(true);
        expect(assetResponse.headers()["content-type"]).toBe("image/webp");
        expect(
          (
            await actorContext.request.get(
              `/fr/stories/${draft.storyId}/assets/${imageId}/file`,
            )
          ).status(),
        ).toBe(404);
        const empty = await actorContext.request.get(
          `/fr/progression/api?releaseId=${randomUUID()}`,
        );
        expect((await empty.json()).runs).toEqual([]);
        const runId = new URL(first.url()).searchParams.get("run")!;
        expect(runId).toBeTruthy();
        // A second isolated browser profile downloads the saved checkpoint from Supabase.
        const secondContext = await browser.newContext({
          ...(baseURL ? { baseURL } : {}),
          hasTouch: true,
          viewport: { width: 375, height: 812 },
        });
        contexts.push(secondContext);
        stack.trackContext(secondContext);
        const second = await secondContext.newPage();
        await login(second, reader.email, reader.password);
        await second.goto(`${releasePath}?run=${runId}`);
        await second
          .getByRole("button", { name: "Reprendre", exact: true })
          .tap();
        await expect(second.locator('[data-sync-status="synced"]')).toBeVisible(
          { timeout: 30000 },
        );
        await actorContext.setOffline(true);
        await secondContext.setOffline(true);
        // Both devices start from the same head and make different real choices.
        await first
          .locator(".phone-app-grid")
          .getByRole("button", { name: /Messages/ })
          .tap();
        await first.getByRole("button", { name: /Noa.*Tu es encore là/ }).tap();
        await first
          .getByRole("button", { name: "Je suis là.", exact: true })
          .tap();
        await second
          .locator(".phone-app-grid")
          .getByRole("button", { name: /Messages/ })
          .tap();
        await second
          .getByRole("button", { name: /Noa.*Tu es encore là/ })
          .tap();
        await second
          .getByRole("button", { name: "Je dois partir.", exact: true })
          .tap();
        await expect(
          first.getByRole("status").filter({ hasText: "suite" }).first(),
        ).toBeVisible();
        await expect(
          first.locator('[data-sync-status="offline"]'),
        ).toBeVisible();
        await expect(
          second.locator('[data-sync-status="offline"]'),
        ).toBeVisible();
        await first.screenshot({
          path: test.info().outputPath("player-offline.png"),
          fullPage: true,
        });
        await actorContext.setOffline(false);
        await expect(first.locator('[data-sync-status="synced"]')).toBeVisible({
          timeout: 30000,
        });
        await secondContext.setOffline(false);
        await expect(
          second.locator('[data-sync-status="conflict"]'),
        ).toBeVisible({ timeout: 30000 });

        await expect(
          second.getByRole("button", {
            name: "Conserver ma progression dans une autre partie",
            exact: true,
          }),
        ).toBeInViewport();
        await second.screenshot({
          path: test.info().outputPath("conflict.png"),
          fullPage: true,
        });
        const download = second.waitForEvent("download");
        await second
          .getByRole("button", { name: "Exporter la sauvegarde", exact: true })
          .tap();
        const exported = await download;
        expect(exported.suggestedFilename()).toContain(runId);
        const backupPath = test.info().outputPath("recovery.json");
        await exported.saveAs(backupPath);
        await second
          .getByRole("button", {
            name: "Conserver ma progression dans une autre partie",
            exact: true,
          })
          .tap();
        await expect(second).not.toHaveURL(new RegExp(`run=${runId}$`));
        await second
          .getByRole("button", { name: "Reprendre", exact: true })
          .tap();
        await expect(second.locator('[data-sync-status="synced"]')).toBeVisible(
          { timeout: 30000 },
        );
        const forkId = new URL(second.url()).searchParams.get("run");
        expect(forkId).not.toBe(runId);
        // The rejected branch remains recoverable until an explicit remote choice.
        await second.goto(`${releasePath}?run=${runId}`);
        await second
          .getByRole("button", { name: "Reprendre", exact: true })
          .tap();
        await expect(
          second.locator('[data-sync-status="conflict"]'),
        ).toBeVisible({ timeout: 30000 });
        second.once("dialog", (d) => d.accept());
        await second
          .getByRole("button", {
            name: "Reprendre la progression distante",
            exact: true,
          })
          .tap();
        await second
          .getByRole("button", { name: "Reprendre", exact: true })
          .tap();
        await expect(second.locator('[data-sync-status="synced"]')).toBeVisible(
          { timeout: 30000 },
        );
        await expect(second.locator(".phone-message-history")).toContainText(
          "Je suis là.",
        );
        await expect(
          second.locator(".phone-message-history"),
        ).not.toContainText("Je dois partir.");

        // Add a new chapter without changing the historical graph, then bind its continuation.
        const current = await authorClient.rpc("load_story_draft", {
          p_story_id: draft.storyId,
        });
        draft = current.data;
        const extended = await authorClient.rpc("save_story_draft", {
          p_story_id: draft.storyId,
          p_command_id: randomUUID(),
          p_expected_revision: draft.revision,
          p_create: false,
          p_patch: {
            chapters: {
              remove: [],
              upsert: [
                { id: "chapter-two", title: "Le lendemain", position: 1 },
              ],
            },
            scenes: {
              remove: [],
              upsert: [
                {
                  id: "scene-two",
                  chapterId: "chapter-two",
                  title: "Aube",
                  position: 0,
                  graph: {
                    sceneId: "scene-two",
                    entryBlockId: "finish",
                    blocks: [
                      {
                        id: "finish",
                        type: "story.end",
                        version: 1,
                        config: { endingId: "reunited" },
                      },
                    ],
                    edges: [],
                  },
                },
              ],
            },
          },
        });
        expect(extended.error).toBeNull();
        const response = await context.request.post(
          `/fr/stories/${draft.storyId}/publication/api`,
          {
            headers: { Origin: new URL(page.url()).origin },
            data: {
              commandId: randomUUID(),
              revision: extended.data.revision,
              chapters: ["chapter", "chapter-two"],
              visibility: "unlisted",
              validateOnly: false,
              continuations: {
                "after-midnight": {
                  chapterId: "chapter-two",
                  sceneId: "scene-two",
                  blockId: "finish",
                },
              },
            },
          },
        );
        expect(response.ok()).toBe(true);
        const updated = await response.json();
        expect(updated.releaseId).toBeTruthy();
        await first.reload();
        await expect(
          first.getByRole("button", {
            name: "Continuer avec les nouveaux chapitres",
            exact: true,
          }),
        ).toBeVisible();
        first.once("dialog", (d) => d.accept());
        await first
          .getByRole("button", {
            name: "Continuer avec les nouveaux chapitres",
            exact: true,
          })
          .tap();
        await expect(first).toHaveURL(new RegExp(updated.releaseId));
        await first
          .getByRole("button", { name: "Reprendre", exact: true })
          .tap();
        await expect(first.locator('[data-sync-status="synced"]')).toBeVisible({
          timeout: 30000,
        });
        const old = await stack.admin
          .from("player_runs")
          .select("control")
          .eq("id", runId)
          .single();
        expect(old.error).toBeNull();
        expect(
          (old.data!.control as { state: { status: string } }).state.status,
        ).toBe("awaiting-content");
        await first.goto("/fr/progression");
        await expect(
          first.getByRole("link", { name: "Reprendre", exact: true }),
        ).toHaveCount(3);
        await first.screenshot({
          path: test.info().outputPath("saved-games.png"),
          fullPage: true,
        });
        await first.goto(releasePath);
        await first
          .getByText("Importer une sauvegarde", { exact: true })
          .first()
          .tap();
        await first
          .getByLabel("Importer une sauvegarde", { exact: true })
          .setInputFiles(backupPath);
        await expect(first.locator('[data-sync-status="synced"]')).toBeVisible({
          timeout: 30000,
        });
        const importedId = new URL(first.url()).searchParams.get("run");
        expect(importedId).not.toBe(runId);
        expect(importedId).not.toBe(forkId);
        await first.goto("/fr/progression");
        await expect(
          first.getByRole("link", { name: "Reprendre", exact: true }),
        ).toHaveCount(4);
      } finally {
        for (const c of contexts) {
          await c.setOffline(false);
          for (const p of c.pages()) await p.close();
        }
        await removePublicationFixtures(stack, ownerIds);
      }
    });
  } finally {
    for (const c of contexts) await c.close();
  }
});
