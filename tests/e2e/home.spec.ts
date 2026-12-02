import { expect, test } from "@playwright/test";
import { activate } from "./activate";

test("shows the content immediately over a looping background video without playback controls", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/fr");
  const hero = page.locator(".home-hero"),
    video = hero.locator("video");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Tout commence par un message.",
  );
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(hero.locator(".hero-actions a")).toHaveCount(2);
  await expect(hero.getByRole("button")).toHaveCount(0);
  expect(
    await video.evaluate((v: HTMLVideoElement) => ({
      muted: v.muted,
      loop: v.loop,
      controls: v.controls,
    })),
  ).toEqual({ muted: true, loop: true, controls: false });
  await expect(video).toHaveAttribute("data-playing", "true");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.1);
  // Observe a real native loop without seeking across the media buffer boundary.
  const looped = await video.evaluate(
    (v: HTMLVideoElement) =>
      new Promise<boolean>((resolve) => {
        let previous = v.currentTime;
        const timer = setTimeout(() => {
          v.removeEventListener("timeupdate", observe);
          resolve(false);
        }, 25000);
        function observe() {
          const now = v.currentTime;
          if (now + 1 < previous) {
            clearTimeout(timer);
            v.removeEventListener("timeupdate", observe);
            resolve(true);
          }
          previous = now;
        }
        v.addEventListener("timeupdate", observe);
        v.playbackRate = 4;
      }),
  );
  expect(looped).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await activate(
    page.getByRole("link", { name: "Entrer dans l’histoire", exact: true }),
  );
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
  await activate(page.locator(".language-switcher summary"));
  await activate(page.getByRole("link", { name: "English", exact: true }));
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveURL(/\/en#studio$/);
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
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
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
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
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
    await expect(page.locator(".home-hero button")).toHaveCount(0);
    await page.locator(".language-switcher summary").tap();
    await page.getByRole("link", { name: "English", exact: true }).tap();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.locator(".language-switcher summary").tap();
    await page.getByRole("link", { name: "Français", exact: true }).tap();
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
