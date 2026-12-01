import { expect, test, type Locator } from "@playwright/test";

// Exercise the actual input device. WebKit on macOS can move a focused mobile
// viewport during emulated mouse clicks; a native tap keeps touch hit testing.
export async function activate(target: Locator) {
  if (test.info().project.use.isMobile) await target.tap();
  else await target.click();
}

export async function check(target: Locator) {
  if (test.info().project.use.isMobile) {
    if (!(await target.isChecked())) await target.tap();
    await expect(target).toBeChecked();
  } else await target.check();
}
