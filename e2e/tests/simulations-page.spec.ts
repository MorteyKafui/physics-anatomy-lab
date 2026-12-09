import { helmholtz, resonanceLength } from "@pa/physics";
import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";

// The Simulations page (Simulations.dc.html, ADR 0049): three cards, only the live one links.
const PAGE = `${WEB}/simulations`;

test("three cards with the model's readings; only the vibrating string opens", async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.getByRole("heading", { level: 1, name: "Simulations" })).toBeVisible();
  const card = (id: string) => page.locator(`[data-simulation="${id}"]`);

  const l1 = resonanceLength({ length: 1, radius: 0.02, temperatureC: 28 }, 512, 1)!;
  const f0 = helmholtz.resonantFrequency(helmholtz.ROUND_BOTTOM_FLASK, {
    waterVolume: 150e-6,
    temperatureC: 28,
  })!;
  await expect(card("resonance-tube").locator("[data-badge]")).toHaveText(
    `L₁ = ${(l1 * 100).toFixed(1)} cm`,
  );
  await expect(card("helmholtz-resonator").locator("[data-badge]")).toHaveText(
    `f₀ = ${f0.toFixed(0)} Hz`,
  );

  // No dead links: the two not built yet say so.
  for (const id of ["resonance-tube", "helmholtz-resonator"]) {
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
  await card("vibrating-string").getByRole("link", { name: "Open the simulation" }).click();
  await expect(page).toHaveURL(/\/simulations\/vibrating-string/);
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
