import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";
import { SIMS } from "./sims";

// The Simulations page (Simulations.dc.html, ADR 0049): a card for each, only the live ones link.
const PAGE = `${WEB}/simulations`;

test("a card for each: picture, title and a line; every one opens", async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.getByRole("heading", { level: 1, name: "Simulations" })).toBeVisible();
  const card = (id: string) => page.locator(`[data-simulation="${id}"]`);

  // Every one listed is built: none says "Coming next".
  await expect(page.getByText("Coming next")).toHaveCount(0);
  // Every picture loads.
  for (const img of await page.locator("[data-simulation] img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
  for (const { id, name } of SIMS) {
    await page.goto(PAGE);
    await card(id).getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`/simulations/${id}`));
  }
});

test("the header marks Simulations, and the topic chips filter", async ({ page }) => {
  await page.goto(PAGE);
  const chips = page.getByRole("group", { name: "Filter by topic" });
  await expect(chips.getByRole("button", { name: /All/ })).toHaveAttribute("aria-pressed", "true");
  await chips.getByRole("button", { name: /Waves and sound/ }).click();
  await expect(page.locator("[data-simulation]:visible")).toHaveCount(
    SIMS.filter((s) => s.topic === "waves").length,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});
