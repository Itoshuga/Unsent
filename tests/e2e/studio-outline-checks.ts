import { expect, test, type Page, type Locator } from "@playwright/test";
import { activate } from "./activate";

export async function checkStudioOutline(page: Page, studioURL: string) {
  await page.goto(studioURL);
  const left = page.locator(".studio-left"),
    nav = left.getByRole("navigation", { name: "Chapitres et scènes" }),
    toolbar = page.locator(".studio-panel-switch");
  const button = (root: Locator, name: string) =>
    activate(root.getByRole("button", { name, exact: true }));
  const dialog = (name: string) =>
    page.getByRole("dialog", { name, exact: true });
  await button(toolbar, "Scènes");
  await expect(nav).toBeVisible();
  const initialChapter = await nav
    .locator(".outline-disclosure strong")
    .first()
    .innerText();
  async function addChapter(title: string) {
    await button(nav, "Nouveau chapitre");
    const form = dialog("Nouveau chapitre");
    await form.getByLabel("Titre", { exact: true }).fill(title);
    await button(form, "Ajouter");
    await expect(form).not.toBeVisible();
  }
  async function addScene(chapter: string, title: string) {
    await button(nav, "Nouvelle scène · " + chapter);
    const form = dialog("Nouvelle scène");
    await form.getByLabel("Titre", { exact: true }).fill(title);
    await button(form, "Ajouter");
    await expect(form).not.toBeVisible();
  }
  await addChapter("Terminus");
  await addScene("Terminus", "Sur le quai");
  await button(nav, "Modifier · Sur le quai");
  const edit = dialog("Modifier la scène");
  await edit.getByLabel("Titre", { exact: true }).fill("Quai nord");
  await edit
    .getByLabel("Chapitre", { exact: true })
    .selectOption({ label: initialChapter });
  await button(edit, "Enregistrer");
  await expect(edit).not.toBeVisible();
  const group = (title: string) =>
    nav.locator(".outline-group").filter({
      has: page.locator(".outline-disclosure strong", { hasText: title }),
    });
  await expect(
    group(initialChapter).getByRole("link", { name: /Quai nord/ }),
  ).toBeVisible();
  const firstScene = await nav
    .locator('a[aria-current="page"] strong')
    .innerText();
  const showOutline = async () => {
    await expect(page.locator(".studio-toolbar")).not.toHaveAttribute(
      "inert",
      "",
    );
    if (
      (await toolbar
        .getByRole("button", { name: "Scènes", exact: true })
        .getAttribute("aria-pressed")) !== "true"
    )
      await button(toolbar, "Scènes");
    await expect(nav).toBeVisible();
  };
  // Follow links from the outline and verify the saved title after switching back.
  await activate(
    group(initialChapter).getByRole("link", { name: /Quai nord/ }),
  );
  await expect(page.locator(".studio-project-title h1")).toHaveText(
    "Quai nord",
  );
  await showOutline();
  await activate(
    group(initialChapter).getByRole("link", { name: firstScene, exact: false }),
  );
  await expect(page.locator(".studio-project-title h1")).toHaveText(firstScene);
  await showOutline();
  // A new scene session initially collapses the other chapters.
  const targetChapter = group("Terminus").locator(".outline-disclosure");
  if ((await targetChapter.getAttribute("aria-expanded")) === "false")
    await activate(targetChapter);
  if (!test.info().project.use.isMobile) {
    const handle = group(initialChapter)
      .locator(".outline-scene")
      .filter({ hasText: "Quai nord" })
      .locator(".outline-grip");
    if (test.info().project.name === "chromium") {
      const touch = await page.context().newCDPSession(page);
      try {
        await touch.send("Emulation.setTouchEmulationEnabled", {
          enabled: true,
          maxTouchPoints: 1,
        });
        const start = await handle.boundingBox(),
          finish = await targetChapter.boundingBox();
        if (!start || !finish) throw Error("Missing outline drag target");
        const from = {
          x: start.x + start.width / 2,
          y: start.y + start.height / 2,
        };
        const to = {
          x: finish.x + finish.width / 2,
          y: finish.y + finish.height / 2,
        };
        await touch.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [from],
        });
        for (let step = 1; step <= 6; step++) {
          const fraction = step / 6;
          await touch.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [
              {
                x: from.x + (to.x - from.x) * fraction,
                y: from.y + (to.y - from.y) * fraction,
              },
            ],
          });
        }
        await touch.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } finally {
        await touch.send("Emulation.setTouchEmulationEnabled", {
          enabled: false,
        });
        await touch.detach();
      }
    } else await handle.dragTo(targetChapter);
    await expect(
      group("Terminus").getByRole("link", { name: /Quai nord/ }),
    ).toBeVisible();
    await group("Terminus")
      .locator(".outline-chapter .outline-grip")
      .dragTo(group(initialChapter).locator(".outline-chapter"), {
        targetPosition: { x: 40, y: 3 },
      });
    await expect(nav.locator(".outline-disclosure strong").first()).toHaveText(
      "Terminus",
      { timeout: 15_000 },
    );
  }
  await button(nav, "Modifier · Terminus");
  const chapter = dialog("Modifier le chapitre");
  await chapter.getByLabel("Titre", { exact: true }).fill("Arrivée");
  await chapter
    .getByLabel("Position")
    .selectOption({ label: "Avant · " + initialChapter });
  await button(chapter, "Enregistrer");
  await expect(chapter).not.toBeVisible();
  await page.screenshot({ path: test.info().outputPath("studio-outline.png") });
  await button(nav, "Supprimer · Quai nord");
  await button(dialog("Supprimer · Quai nord"), "Supprimer");
  await expect(nav.getByRole("link", { name: /Quai nord/ })).toHaveCount(0);
  await addScene("Arrivée", "Retour");
  // Deleting the chapter that owns the open scene must open a surviving scene.
  await button(nav, "Supprimer · " + initialChapter);
  await button(dialog("Supprimer · " + initialChapter), "Supprimer");
  await expect(page).not.toHaveURL(studioURL);
  await expect(page.locator(".studio-project-title h1")).toHaveText("Retour");
  await showOutline();
  await button(nav, "Supprimer · Retour");
  await button(dialog("Supprimer · Retour"), "Supprimer");
  await expect(page).toHaveURL(/\?view=chapters$/);
}
