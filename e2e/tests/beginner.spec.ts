import { benchPeriod } from "@pa/experiments";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { LAB, lengthBox } from "./walk";
import { expectGoalsTicked } from "./lesson";
import { expectMeasureFramed } from "./step-camera";

/**
 * The bar for the lab (docs/planning/lab-overhaul-plan.md): someone who knows no physics finishes
 * the practical on Auto, Question to Report, using only what the coach shows them.
 *
 * So this run never names a part, a slot or a length. At every turn it does only what the screen
 * points to: the part or place the coach lights (marked as the current step), "Fix it for me" when
 * the coach offers it, the reading the coach names next, and the step's own button to go on. A
 * beginner who guesses at Predict guesses the first answer.
 */

test.describe.configure({ timeout: 240_000 });

/** The step's own buttons to go on, the one that does the most for a beginner first. */
const GO_ON = [
  "Got it, next part",
  "Got it",
  "Standard",
  "Fill in my readings",
  "Carry on as it is",
  /^Continue to /,
  /^Finish (building|measuring|tabulating|plotting|analysing)$/,
];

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

/** Pressed once in a step, they stay on screen: a beginner does not press them again. */
const ONCE = new Set(["Standard", "Fill in my readings"]);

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

/** Time twenty oscillations as the coach's count-along calls the passes. */
async function timeTwenty(page: Page) {
  const l = Number(await lengthBox(page).inputValue()) / 100;
  const T = benchPeriod(9.81, l);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let k = 0; k < 20; k++) {
    await page.clock.runFor(T * 1000);
    await page.getByRole("button", { name: "Count a pass" }).click();
  }
  await page.getByRole("button", { name: "Stop", exact: true }).click();
}

/** Do what the coach's next-reading card says: set the length it names, or time a reading. */
async function followNextReading(page: Page, card: Locator): Promise<boolean> {
  // The stopwatch and the length are on the bench once any drill has gone.
  if (!(await lengthBox(page).isVisible())) return false;
  const text = (await card.textContent()) ?? "";
  const set = /set l to ([\d.]+) m/.exec(text);
  if (set) {
    await lengthBox(page).fill((Number(set[1]) * 100).toFixed(1));
    await lengthBox(page).press("Enter");
    return true;
  }
  if (/^Time it at /.test(text)) {
    await timeTwenty(page);
    return true;
  }
  return false;
}

test("a beginner on Auto goes from Question to Report using only the coach's guidance", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(LAB);
  // The tour and the larger-screen notice are offered first; a beginner says not now.
  const notNow = page.getByRole("region", { name: "A tour of the lab" }).getByRole("button", {
    name: "Not now",
  });
  await expect(notNow).toBeVisible();
  await notNow.click();

  const report = page.getByRole("link", { name: "Open your report" });
  let stepNow = "";
  const pressedOnce = new Set<string>();
  let waited = 0;
  for (let turn = 0; turn < 250 && !(await report.isVisible()); turn++) {
    const label =
      (await page
        .getByText(/^Step \d+ of 10 · /)
        .first()
        .textContent()) ?? "";
    if (label !== stepNow) {
      stepNow = label;
      pressedOnce.clear();
    }

    const fix = page.getByRole("button", { name: "Fix it for me" });
    // What the coach lights: the next part or place (the step strip marks its step the same way).
    const lit = page.locator('button[aria-current="step"]:not(nav button)');
    const predict = page.getByRole("button", { name: "It takes longer" });
    const next = page.locator("[data-next-reading]");

    // The practice drill before the first reading comes first when it is open.
    const drill = page.getByRole("button", {
      name: /^(Skip the practice|Done, take the readings)$/,
    });
    const action = await firstVisible([fix, lit, drill]);
    if (action) {
      await action.click();
    } else if (
      (await predict.isVisible()) &&
      (await page.getByRole("button", { name: "Continue to Build" }).isDisabled())
    ) {
      // Predict: a guess, the first answer offered.
      await predict.click();
    } else if (
      (await next.isVisible()) &&
      !/^Every length is timed/.test((await next.textContent()) ?? "")
    ) {
      // Measure as the coach says; if the bench is not ready yet (a drill loading), wait.
      if (!(await followNextReading(page, next))) await page.waitForTimeout(250);
    } else {
      const go = await firstVisible(
        GO_ON.filter((name) => typeof name !== "string" || !pressedOnce.has(name)).map((name) =>
          page.getByRole("button", typeof name === "string" ? { name, exact: true } : { name }),
        ),
      );
      if (!go) {
        // A panel that loads with its step may not be there yet: wait, as a beginner would.
        if (++waited > 20)
          throw new Error(`Stuck at ${stepNow}: nothing on screen says what to do next`);
        await page.waitForTimeout(250);
        continue;
      }
      waited = 0;
      const label = (await go.textContent())?.trim() ?? "";
      if (ONCE.has(label)) pressedOnce.add(label);
      await go.click();
    }
    // Let the lab answer before looking again.
    await page.clock.runFor(300);
  }

  await expect(report).toBeVisible();
  await expect(page.getByText("Step 10 of 10 · Report").first()).toBeVisible();
  // Every step was reached on the way: the step strip opens only the steps a student has reached.
  for (const name of STEP_NAMES)
    await expect(
      page.getByRole("button", { name: new RegExp(`^\\d+ ${name}( Done)?$`) }).first(),
    ).toBeEnabled();
  await report.click();
  await expect(page).toHaveURL(`${LAB}/report`);

  // Live tiles and What changed (LiveTiles board): back at Measure, the run's own readings,
  // and what changed between the last two lengths.
  await page.goto(LAB);
  await page
    .getByRole("button", { name: /^\d+ Measure( Done)?$/ })
    .first()
    .click();
  // The view follows the step (StepCamera board): Measure opens framed on its parts.
  await expectMeasureFramed(page, /^Step 5, Measure: the rule at the clamp and the bob’s mark$/);
  const tiles = page.getByRole("region", { name: "Your readings" });
  await expect(tiles).toBeVisible();
  await expect(tiles).toContainText("5 of 5");
  const changed = page.getByRole("region", { name: "What changed" });
  await expect(changed).toBeVisible();
  await expect(changed).not.toContainText("Your first reading");

  // Lesson details (LessonDetails board): every goal ticked itself on the way.
  await expectGoalsTicked(page, "simple-pendulum", 4);
});
