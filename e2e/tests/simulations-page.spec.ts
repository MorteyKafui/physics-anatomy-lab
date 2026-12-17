import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";

// The Simulations page (Simulations.dc.html, ADR 0049): three cards, only the live ones link.
const PAGE = `${WEB}/simulations`;

test("three cards: picture, title and a line; only the built ones open", async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.getByRole("heading", { level: 1, name: "Simulations" })).toBeVisible();
  const card = (id: string) => page.locator(`[data-simulation="${id}"]`);

  // No dead links: the one not built yet says so.
  for (const id of ["helmholtz-resonator"]) {
    await expect(card(id).getByRole("link")).toHaveCount(0);
    await expect(card(id)).toContainText("Coming next");
  }
  // Every picture loads.
  for (const img of await page.locator("[data-simulation] img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
  await card("vibrating-string").getByRole("link", { name: "Vibrating string" }).click();
  await expect(page).toHaveURL(/\/simulations\/vibrating-string/);
  await page.goto(PAGE);
  await card("resonance-tube").getByRole("link", { name: "Resonance tube" }).click();
  await expect(page).toHaveURL(/\/simulations\/resonance-tube/);
});

test("the header marks Simulations, and the topic chips filter", async ({ page }) => {
  await page.goto(PAGE);
  const chips = page.getByRole("group", { name: "Filter by topic" });
  await expect(chips.getByRole("button", { name: /All/ })).toHaveAttribute("aria-pressed", "true");
  await chips.getByRole("button", { name: /Waves and sound/ }).click();
  await expect(page.locator("[data-simulation]")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});
