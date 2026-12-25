import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { plotAsTold } from "./desk";
import {
  finishPlotting,
  LAB,
  results,
  setLengthCm,
  tabulateToPlot,
  timeFor,
  toMeasure,
} from "./walk";

// Your notes, in place of Conclude (ADR 0059): a student's own readings, read back to them.
test.describe.configure({ timeout: 150_000 });

const notes = (page: Page) => page.getByRole("region", { name: "Your notes" });
const note = (page: Page, id: string) => notes(page).locator(`[data-note="${id}"]`);
const step = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Stages" }).getByRole("button", { name: new RegExp(name) });

/** Two timings at each of five lengths, close to what this room gives, but for a slip at one. */
async function aRun(page: Page, slipAt?: number) {
  await toMeasure(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  for (const cm of [60, 70, 80, 90, 100]) {
    await setLengthCm(page, cm);
    for (const more of [0, 0.1])
      await timeFor(page, 40.1 * Math.sqrt(cm / 100) + more + (cm === slipAt ? 2 : 0));
  }
  await page.getByRole("button", { name: "Finish measuring" }).click();
  await tabulateToPlot(page);
  await finishPlotting(page);
  await page.getByRole("button", { name: "Finish analysing" }).click();
  await expect(notes(page)).toBeVisible();
  await page.clock.resume();
}

test("the notes say how good g is, what is worth taking again, and nothing it did not see", async ({
  page,
}) => {
  await aRun(page);
  await expect(note(page, "result")).toContainText("The accepted value here is 9.81 m s⁻²");
  await expect(note(page, "result")).toContainText("as close as they can be expected");
  await expect(note(page, "result")).toContainText(/g = 9\.\d+ ± 0\.\d+ m s⁻²/);
  // These timings were stopped without counting 20 swings, so nobody is praised for counting them.
  await expect(note(page, "good")).toHaveCount(0);
  await expect(note(page, "again")).toContainText("Every point sits close to your line");
  await expect(note(page, "own")).toBeVisible();
  // Nothing is left unfilled.
  await expect(notes(page)).not.toContainText(/\{\w+\}|NaN|undefined/);

  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sideways).toBe(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")).map((v) => v.id),
  ).toEqual([]);
});

test("the reading out of line is named, taken again, and the table, graph and notes follow it", async ({
  page,
}) => {
  await aRun(page, 80);
  const again = note(page, "again");
  await expect(again).toContainText("One reading is worth taking again");
  await expect(again).toContainText("At l = 0.800 m the cross is");
  await expect(again).toContainText("above the best line");
  await again.getByRole("button", { name: "Take it again" }).click();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();

  // Three more timings there, with no slip; the table takes them and works out a new mean.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await setLengthCm(page, 80);
  for (let i = 0; i < 3; i += 1) await timeFor(page, 40.1 * Math.sqrt(0.8));
  await step(page, "Tabulate").click();
  await results(page).getByRole("button", { name: "Fill in my readings" }).click();
  await expect(results(page).getByRole("columnheader", { name: /^t₄/ })).toBeVisible();

  // Its cross no longer stands for it, so the lab asks for that one again and no other.
  await step(page, "Plot").click();
  await expect(page.locator("#graph-status")).toContainText("l = 0.80");
  await plotAsTold(page);
  await step(page, "Your notes").click();
  await expect(note(page, "again")).toContainText(/At l = 0\.800 m the cross is|Every point/);
  await page.clock.resume();
});

test("the conclusion is the student's to write: kept, in the report, and the lab's on asking", async ({
  page,
}) => {
  await aRun(page);
  const box = page.getByRole("textbox", { name: "Your conclusion" });
  await expect(box).toHaveValue(/^The straight line shows that T² is proportional to l\./);
  // Whole: its last line comes a moment after the rest, and would move the caret of what is typed.
  await expect(box).toHaveValue(/from the accepted value here, 9\.81 m s⁻²\.$/);
  const mine = "A longer pendulum swings more slowly. I found g close to what the book gives.";
  await box.fill(mine);
  await expect(note(page, "own")).toContainText("Saved in your report.");
  await page.reload();
  await expect(box).toHaveValue(mine);

  await page.getByRole("button", { name: "Write the report" }).click();
  await page.getByRole("link", { name: "Open your report" }).click();
  await expect(page.getByRole("region", { name: "Report preview" }).getByText(mine)).toBeVisible();

  await page.goto(LAB);
  await step(page, "Your notes").click();
  await page.getByRole("button", { name: "Use the lab’s sentence" }).click();
  await expect(box).toHaveValue(/^The straight line shows/);
});

test("with only two lengths the notes ask for more, and claim no certainty", async ({ page }) => {
  await toMeasure(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await timeFor(page, 35.9);
  await timeFor(page, 35.8);
  await setLengthCm(page, 90);
  await timeFor(page, 38);
  await timeFor(page, 38.1);
  await page.getByRole("button", { name: "Finish measuring" }).click();
  await tabulateToPlot(page);
  await finishPlotting(page);
  await page.getByRole("button", { name: "Finish analysing" }).click();
  await expect(note(page, "result")).toContainText("misses neither");
  await note(page, "again").getByRole("button", { name: "Take more readings" }).click();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
});
