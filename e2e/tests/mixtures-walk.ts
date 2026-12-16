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
