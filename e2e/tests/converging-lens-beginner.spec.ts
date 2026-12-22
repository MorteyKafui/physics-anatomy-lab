import { expect, test, type Locator, type Page } from "@playwright/test";

import { LENS, PINS } from "./lens-walk";
import { serious } from "./ohms-walk";
import { expectGoalsTicked } from "./lesson";
import { expectMeasureFramed } from "./step-camera";

/**
 * The bar for the lab (docs/planning/lab-overhaul-plan.md), for both lens experiments: someone who
 * knows no physics finishes the experiment on Auto, Question to Report, using only what the coach
 * shows them.
 *
 * So these runs never name a part, a place on the scale or a distance. At every turn they do only
 * what the screen points to: the shelf tile or button the coach lights (marked as the current
 * step), "Fix it for me" when the coach offers it, and the step's own button to go on. A beginner
 * who guesses at Predict guesses the first answer. On the way each makes the mistake beginners
 * make most, reading before the image is sharp (or while there is still parallax), and lets the
 * coach put it right.
 */

test.describe.configure({ timeout: 300_000 });

/** The step's own buttons to go on, the one that does the most for a beginner first. */
const GO_ON = [
  "Next part",
  "Got it: on to Predict",
  "Start setting up",
  "Done, take the readings",
  "Standard",
  "Fill in my readings",
  "Carry on as it is",
  /^Continue to /,
  /^Finish (building|measuring|tabulating|plotting|analysing)$/,
];
/** Pressed once in a step, they stay on screen: a beginner does not press them again. */
const ONCE = new Set(["Standard", "Fill in my readings"]);
const STEP_NAMES = [
  "Question",
  "Predict",
  "Build",
  "Check",
  "Measure",
  "Tabulate",
  "Plot",
  "Analyse",
  "Conclude",
  "Report",
];

/** The first of these that is on screen and can be pressed (and is not pressed already), or none. */
async function firstVisible(candidates: Locator[]): Promise<Locator | undefined> {
  for (const c of candidates) {
    const b = c.first();
    if (
      (await c.count()) > 0 &&
      (await b.isVisible()) &&
      (await b.isEnabled()) &&
      (await b.getAttribute("aria-pressed")) !== "true"
    )
      return b;
  }
  return undefined;
}

/**
 * Walk the experiment on Auto, from Question to Report, pressing only what the coach lights; the
 * mistake is made once, at the first reading.
 */
async function beginnerRun(
  page: Page,
  url: string,
  { guess, mistake }: { guess: string; mistake: { card: string; ready: RegExp } },
) {
  await page.goto(url);
  const notNow = page.getByRole("region", { name: "A tour of the lab" }).getByRole("button", {
    name: "Not now",
  });
  await expect(notNow).toBeVisible();
  await notNow.click();

  const report = page.getByRole("link", { name: "Open your report" });
  const coach = page.locator("[data-bench-coach]");
  let stepNow = "";
  const pressedOnce = new Set<string>();
  let waited = 0;
  let madeMistake = false;
  for (let turn = 0; turn < 700 && !(await report.isVisible()); turn++) {
    const label =
      (await page
        .getByText(/^Step \d+ of 10 · /)
        .first()
        .textContent()) ?? "";
    if (label !== stepNow) {
      stepNow = label;
      pressedOnce.clear();
    }
    // At the first reading, the beginner reads too soon, twice, and lets the coach fix it.
    const take = page.getByRole("button", { name: "Take this reading" });
    if (
      !madeMistake &&
      label.endsWith("Measure") &&
      (await take.isVisible()) &&
      (await page.locator("[data-workspace]").isVisible()) &&
      mistake.ready.test((await page.locator("[data-next-reading]").textContent()) ?? "")
    ) {
      madeMistake = true;
      const rows = page.locator("[data-readings-table] tbody tr");
      const before = await rows.count();
      for (let i = 0; i < 2; i++) {
        await take.click();
        await expect(coach.getByText(mistake.card)).toBeVisible();
      }
      await expect(coach.getByText("Second try. You can let the coach fix it.")).toBeVisible();
      // Neither try is written down.
      await expect(rows).toHaveCount(before);
      expect(await serious(page)).toEqual([]);
      continue;
    }

    const fix = page.getByRole("button", { name: "Fix it for me" });
    // What the coach lights: the next shelf tile or button (not the step strip, not a holder's
    // handle, which is dragged rather than pressed).
    const lit = page.locator(
      'button[aria-current="step"]:not(nav button):not([data-holder-handle])',
    );
    const predict = page.getByRole("button", { name: guess });
    const action = await firstVisible([fix, lit]);
    if (action) {
      waited = 0;
      await action.click();
    } else if (
      (await predict.isVisible()) &&
      (await page.getByRole("button", { name: "Continue to Build" }).isDisabled())
    ) {
      await predict.click();
    } else {
      const go = await firstVisible(
        GO_ON.filter((name) => typeof name !== "string" || !pressedOnce.has(name)).map((name) =>
          page.getByRole("button", typeof name === "string" ? { name, exact: true } : { name }),
        ),
      );
      if (!go) {
        // A panel that loads with its step may not be there yet: wait, as a beginner would.
        if (++waited > 40)
          throw new Error(`Stuck at ${stepNow}: nothing on screen says what to do next`);
        await page.waitForTimeout(250);
        continue;
      }
      waited = 0;
      const name = (await go.textContent())?.trim() ?? "";
      if (ONCE.has(name)) pressedOnce.add(name);
      await go.click();
    }
  }

  expect(madeMistake).toBe(true);
  await expect(report).toBeVisible();
  await expect(page.getByText("Step 10 of 10 · Report").first()).toBeVisible();
  for (const name of STEP_NAMES)
    await expect(
      page.getByRole("button", { name: new RegExp(`^\\d+ ${name}( Done)?$`) }).first(),
    ).toBeEnabled();
  expect(await serious(page)).toEqual([]);
  await report.click();
  await expect(page).toHaveURL(`${url}/report`);

  // Live tiles and What changed (LiveTiles board): back at Measure, the run's own readings,
  // and what changed between the last two.
  await page.goto(url);
  await page
    .getByRole("button", { name: /^\d+ Measure( Done)?$/ })
    .first()
    .click();
  // The view follows the step (StepCamera board): Measure opens framed on its parts.
  await expectMeasureFramed(page, /^Step 5, Measure: the /);
  const tiles = page.getByRole("region", { name: "Your readings" });
  await expect(tiles).toBeVisible();
  await expect(tiles).toContainText("Measured so far");
  const changed = page.getByRole("region", { name: "What changed" });
  await expect(changed).toBeVisible();
  await expect(changed).not.toContainText("Your first reading");
  // Set, not yet measured: move the lens 1 cm and the first tile shows the new distance in amber,
  // the other "measure it", until the student measures it.
  await page.locator('[data-control="lens"]').getByRole("button", { name: "+1 cm" }).click();
  await expect(tiles.locator(":scope > div").first()).toContainText("set, not yet measured");
  await expect(tiles.getByText("measure it", { exact: true })).toHaveCount(1);
  await expect(changed).toContainText("Measure again to find out what that does");
  expect(await serious(page)).toEqual([]);

  // Review (FixExperiment board): the run's result is there, and the screen passes axe.
  await page.goto(`${url}/review`);
  await expect(page.getByRole("heading", { name: "What went wrong in this run" })).toBeVisible();
  await expect(page.locator("main .font-mono.text-xl").first()).not.toHaveText("–");
  expect(await serious(page)).toEqual([]);

  // Lesson details (LessonDetails board): every goal ticked itself on the way.
  await expectGoalsTicked(page, url.split("/").at(-1)!, url === PINS ? 3 : 4, "measure");
  expect(await serious(page)).toEqual([]);
}

test("a beginner on Auto sets up, focuses and reports the converging lens using only the coach's guidance", async ({
  page,
}) => {
  await beginnerRun(page, LENS, {
    guess: "It moves further from the lens",
    mistake: { card: "The image is not sharp yet", ready: /move the screen/ },
  });
});

test("a beginner on Auto finds the image with two pins and reports it using only the coach's guidance", async ({
  page,
}) => {
  await beginnerRun(page, PINS, {
    guess: "Further from the lens",
    mistake: { card: "There is still parallax", ready: /move the search pin/ },
  });
});
