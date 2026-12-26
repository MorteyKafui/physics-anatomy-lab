import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { LAB } from "./walk";

const lite = (page: Page) => page.locator("html[data-lite]");
const openSettings = (page: Page) =>
  page.getByRole("button", { name: "Lab settings" }).first().click();
const toggle = (page: Page) => page.getByRole("switch", { name: "Lite mode" });

test("Lite mode is a switch in the settings, plainer to draw, and kept", async ({ page }) => {
  await page.goto(LAB);
  const shadow = page.locator(".pa-cast").first();
  await expect(shadow).toBeAttached();
  await expect(shadow).toHaveCSS("filter", /blur/);
  await openSettings(page);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  await expect(lite(page)).toBeAttached();
  await expect(shadow).toHaveCSS("filter", "none");
  // The whole site, and the next visit.
  await page.goto(`${WEB}/simulations/vibrating-string`);
  await expect(lite(page)).toBeAttached();
  await page.goto(LAB);
  await openSettings(page);
  await toggle(page).click();
  await expect(lite(page)).toHaveCount(0);
});

test("a phone with 2 GB of memory starts in Lite mode, and its owner can turn it off", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => 2 }),
  );
  await page.goto(LAB);
  await expect(lite(page)).toBeAttached();
  await openSettings(page);
  await toggle(page).click();
  await expect(lite(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Lab settings" }).first()).toBeVisible();
  await expect(lite(page)).toHaveCount(0);
});
