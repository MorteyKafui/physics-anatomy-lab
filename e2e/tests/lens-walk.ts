import { expect, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { throughIntroduction } from "./room";

/** What the two lens experiments' tests share: the shelf, the bench's precise controls, the coach's notes. */

export const LENS = `${WEB}/lab/converging-lens`;
export const PINS = `${WEB}/lab/converging-lens-pins`;

/** Everything each experiment needs, as its shelf names it. */
export const APPARATUS = {
  screen: ["rule", "raybox", "lens", "screen"],
  pins: ["rule", "pin-object", "lens", "pin-search"],
} as const;

/** Through the Introduction to Build. */
export async function toBuild(page: Page, method: "screen" | "pins") {
  await page.goto(method === "screen" ? LENS : PINS);
  await throughIntroduction(page);
}

/** Build starts at the apparatus shelf: take every part the experiment needs, then set up. */
export async function pickApparatus(page: Page, method: "screen" | "pins") {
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
 * From Finish building on to Measure, skipping the scale-reading drill that comes before the first reading
 * (a test about something else does not practise first).
 */
export async function continueToMeasure(page: Page) {
  await expect(page.getByText("Step 3 of 8 · Measure").first()).toBeVisible();
  const drill = page.locator("[data-skill-drill]");
  const bench = page.locator("[data-workspace]");
  await expect(drill.or(bench).first()).toBeVisible();
  if (await drill.isVisible())
    await page.getByRole("button", { name: "Skip the practice" }).click();
  await expect(bench).toBeVisible();
}

/** A precise control's value typed in, as a student does, then Enter. */
export async function type(page: Page, name: string, value: number, places = 1) {
  const box = page.getByRole("textbox", { name, exact: true });
  await box.fill(value.toFixed(places));
  await box.press("Enter");
  await expect(box).toHaveValue(value.toFixed(places));
}

/** The place the coach's note names, cm ("It will be near 87.2 cm on the scale."). */
export async function nearPlace(page: Page): Promise<number> {
  const note = (await page.locator("[data-next-reading]").textContent()) ?? "";
  const m = note.match(/near ([\d.]+) cm/);
  if (!m) throw new Error(`the coach names no place: ${note}`);
  return Number(m[1]);
}

/** The readings taken so far, as the readings table shows them, one row each. */
export const readingRows = (page: Page) => page.locator("[data-readings-table] tbody tr");
