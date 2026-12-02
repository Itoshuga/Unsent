import { expect, test } from "@playwright/test";
import { activate } from "./activate";

test("plays the introduction once, supports pause and replay, and reveals usable actions on its final frame", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/fr");
  const hero = page.locator(".home-hero"),
    video = hero.locator("video");
  await expect(hero).toHaveAttribute("data-phase", "playing");
  await expect(page.getByRole("heading", { level: 1 })).not.toBeVisible();
  expect(
    await video.evaluate((v: HTMLVideoElement) => ({
      muted: v.muted,
      loop: v.loop,
    })),
  ).toEqual({ muted: true, loop: false });
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.1);
  await activate(
    page.getByRole("button", { name: "Mettre la vidéo en pause" }),
  );
  await expect(hero).toHaveAttribute("data-phase", "paused");
  const pausedTime = await video.evaluate(
    (v: HTMLVideoElement) => v.currentTime,
  );
  await page.waitForTimeout(300);
  expect(
    await video.evaluate((v: HTMLVideoElement) => v.currentTime),
  ).toBeCloseTo(pausedTime, 1);
  await activate(page.getByRole("button", { name: "Reprendre la vidéo" }));
  await expect(hero).toHaveAttribute("data-phase", "playing");
  // Seek through the native media API; the browser must emit its real ended event.
  await video.evaluate((v: HTMLVideoElement) => {
    v.currentTime = v.duration - 0.3;
  });
  await expect(hero).toHaveAttribute("data-phase", "complete");
  const finalTime = await video.evaluate(
    (v: HTMLVideoElement) => v.currentTime,
  );
  expect(
    await video.evaluate(
      (v: HTMLVideoElement) =>
        v.ended && v.paused && v.duration - v.currentTime < 0.1,
    ),
  ).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Tout commence par un message.",
  );
  await expect(hero.locator(".hero-actions a")).toHaveCount(2);
  await page.waitForTimeout(500);
  expect(await video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBe(
    finalTime,
  );
  await activate(page.getByRole("button", { name: "Revoir l’introduction" }));
  await expect(hero).toHaveAttribute("data-phase", "playing");
  expect(
    await video.evaluate((v: HTMLVideoElement) => v.currentTime),
  ).toBeLessThan(3);
  await activate(page.getByRole("button", { name: "Passer l’introduction" }));
  const primary = page.getByRole("link", {
    name: "Entrer dans l’histoire",
    exact: true,
  });
  await expect(primary).toBeFocused();
  await activate(primary);
  await expect(page).toHaveURL(/\/fr\/sign-up$/);
});

test("respects reduced motion without downloading video and keeps compact navigation usable", async ({
  page,
}) => {
  const mediaRequests: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".mp4")) mediaRequests.push(r.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/fr");
  await expect(page.locator(".home-hero")).toHaveAttribute(
    "data-phase",
    "complete",
  );
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".home-hero video")).not.toHaveAttribute("src");
  expect(mediaRequests).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const menu = page.locator(".site-menu");
  await activate(menu.locator("summary"));
  await expect(menu).toHaveAttribute("open", "");
  await activate(
    menu.getByRole("link", { name: "Créer une histoire", exact: true }),
  );
  await expect(page).toHaveURL(/\/fr#studio$/);
  await expect(menu).not.toHaveAttribute("open");
  await expect(page.locator("#studio")).toBeInViewport();
  await page.getByRole("banner").scrollIntoViewIfNeeded();
  await activate(menu.locator("summary"));
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("open");
  await expect(menu.locator("summary")).toBeFocused();
  await activate(page.getByRole("link", { name: "EN", exact: true }));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "It all starts with a message.",
  );
  expect(mediaRequests).toEqual([]);
});

test("keeps the home actions available when autoplay is denied", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () =>
      Promise.reject(new DOMException("Autoplay denied", "NotAllowedError"));
  });
  await page.goto("/fr");
  await expect(page.locator(".home-hero")).toHaveAttribute(
    "data-phase",
    "complete",
  );
  await activate(
    page.getByRole("link", { name: "Découvrir le projet", exact: true }),
  );
  await expect(
    page.getByRole("heading", { name: "Un téléphone. Mille vies possibles." }),
  ).toBeInViewport();
});

test("falls back to the final still when the video cannot load", async ({
  page,
}) => {
  await page.route("**/media/*.mp4", (route) => route.abort());
  await page.goto("/fr");
  await expect(page.locator(".home-hero")).toHaveAttribute(
    "data-phase",
    "complete",
  );
  await expect(
    page.getByRole("link", { name: "Entrer dans l’histoire", exact: true }),
  ).toBeVisible();
  expect(
    await page
      .locator(".hero-still")
      .evaluate(
        (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
      ),
  ).toBe(true);
});

test("offers the same content and native navigation without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    ...(baseURL ? { baseURL } : {}),
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  try {
    const page = await context.newPage();
    await page.goto("/fr");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".home-hero .hero-actions a")).toHaveCount(2);
    await expect(page.locator(".hero-media-controls")).not.toBeVisible();
    await page.locator(".site-menu summary").tap();
    await page
      .locator(".site-menu")
      .getByRole("link", { name: "Créer une histoire", exact: true })
      .tap();
    await expect(page).toHaveURL(/\/fr#studio$/);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    await context.close();
  }
});
