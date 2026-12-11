import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** What the Ohm's law tests share: the diagram's leads, wiring them, and the accessibility check. */

export const DIAGRAM: [string, string][] = [
  ["cell+", "R.1"],
  ["R.2", "A+"],
  ["A-", "wire.Q"],
  ["jockey", "wire.P"],
  ["wire.P", "key.1"],
  ["key.2", "cell-"],
  ["V+", "cell+"],
  ["V-", "cell-"],
];

export const serious = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
};

export const terminal = (page: Page, t: string) => page.locator(`[data-terminal-button="${t}"]`);

/** Everything the practical needs, as the shelf names it. */
export const APPARATUS = [
  "cells",
  "key",
  "resistor",
  "ammeter",
  "voltmeter",
  "wire",
  "jockey",
  "leads",
];

/** Build starts at the apparatus shelf: take every part the circuit needs, then start wiring. */
export async function pickApparatus(page: Page) {
  for (const p of APPARATUS) {
    const tile = page.locator(`[data-shelf="${p}"]`);
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Start wiring" }).click();
  await expect(terminal(page, "cell+")).toBeVisible();
}

/** The jockey's position, typed as a student does: PJ in centimetres, then Enter. */
export const pjBox = (page: Page) => page.getByRole("textbox", { name: "Jockey position, PJ" });
export async function setPJ(page: Page, cm: number) {
  await pjBox(page).fill(String(cm));
  await pjBox(page).press("Enter");
  await expect(pjBox(page)).toHaveValue(cm.toFixed(1));
}

/** The readings taken so far, from the readings table, one row each ("No contact", "40.0", …). */
export async function readingPlaces(page: Page) {
  return page.locator("[data-readings-table] tbody tr td:first-child").allTextContents();
}

/**
 * Join each pair of terminals, as a student does: one lead, then wait to see it in the list of
 * leads before the next. Each join is saved before the screen shows it, so pressing on (or
 * pressing "Finish building") before the last lead shows checks the circuit without it.
 */
export async function wire(page: Page, leads: [string, string][]) {
  // At the start of Build the shelf comes first (it loads with the step).
  await expect(page.locator("[data-shelf], [data-terminal-button]").first()).toBeVisible();
  if (await page.locator("[data-shelf]").first().isVisible()) await pickApparatus(page);
  const drawn = page.getByRole("button", { name: /^Remove the lead from / });
  for (const [a, b] of leads) {
    const before = await drawn.count();
    await terminal(page, a).click();
    await terminal(page, b).click();
    await expect(drawn).toHaveCount(before + 1);
  }
}

/**
 * From Check on to Measure, skipping the meter-reading drill that comes before the first reading
 * (a test about something else does not practise first).
 */
export async function continueToMeasure(page: Page) {
  await page.getByRole("button", { name: "Continue to Measure" }).click();
  // Measure itself first: until the step changes, Check's bench is still on screen.
  await expect(page.getByText("Step 5 of 10 · Measure").first()).toBeVisible();
  // The drill or the bench, whichever the step shows (each loads with it): not the panel's key
  // button, which is there before either has loaded.
  const drill = page.locator("[data-skill-drill]");
  const bench = page.locator("[data-workspace]");
  await expect(drill.or(bench).first()).toBeVisible();
  if (await drill.isVisible())
    await page.getByRole("button", { name: "Skip the practice" }).click();
  await expect(bench).toBeVisible();
}
