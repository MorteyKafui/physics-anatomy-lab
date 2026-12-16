import { expect, type Page } from "@playwright/test";

/** What the method of mixtures tests share: the shelf at the start of Build. */

/** Everything each experiment needs, as its shelf names it. */
export const APPARATUS = {
  water: ["calorimeter", "thermometer", "stirrer", "cylinder", "beaker", "tripod", "burner"],
  solid: [
    "balance",
    "block",
    "beaker",
    "tripod",
    "burner",
    "calorimeter",
    "thermometer",
    "stirrer",
  ],
} as const;

/** Build starts at the apparatus shelf: take every part the experiment needs, then set up. */
export async function pickApparatus(page: Page, method: "water" | "solid") {
  await expect(page.locator("[data-shelf]").first()).toBeVisible();
  for (const p of APPARATUS[method]) {
    const tile = page.locator(`[data-shelf="${p}"]`);
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Start setting up" }).click();
  await expect(page.locator("[data-workspace]")).toBeVisible();
}

/**
 * Past the thermometer-reading drill that comes before the first reading, if this step shows it
 * (a test about something else does not practise first).
 */
export async function skipDrill(page: Page) {
  // Measure first: the Check step's bench is not the one to wait for.
  await expect(page.getByText("Step 5 of 10 · Measure").first()).toBeVisible();
  const drill = page.locator("[data-skill-drill]");
  const bench = page.locator("[data-workspace]");
  await expect(drill.or(bench).first()).toBeVisible();
  if (await drill.isVisible())
    await page.getByRole("button", { name: "Skip the practice" }).click();
  await expect(bench).toBeVisible();
}
