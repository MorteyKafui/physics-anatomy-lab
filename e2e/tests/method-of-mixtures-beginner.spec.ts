import { expect, test, type Locator, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { serious } from "./ohms-walk";
import { expectGoalsTicked } from "./lesson";
import { expectMeasureFramed } from "./step-camera";

/**
 * The bar for the lab (docs/planning/lab-overhaul-plan.md), for both method of mixtures
 * experiments: someone who knows no physics finishes the experiment on Auto, Question to Report,
 * using only what the coach shows them.
 *
 * So these runs never name a volume, a mass or a temperature. At every turn they do only what the
 * screen points to: the shelf tile or button the coach lights (marked as the current step), "Fix
 * it for me" when the coach offers it, and the step's own button to go on; while the coach says
 * to wait, they wait (the page's clock is driven by the test, so a minute takes no time). A
 * beginner who guesses at Predict guesses the first answer. On the way each makes the mistake
 * beginners make most, reading the thermometer too soon, and the coach marks it at once.
 */

test.describe.configure({ timeout: 300_000 });

const GO_ON = [
  "Next part",
  "Got it: on to Predict",
  "Start setting up",
  "Standard",
  "Fill in my readings",
  "Done, take the readings",
  "Carry on as it is",
  /^Continue to /,
  /^Finish (building|measuring|tabulating|plotting|analysing)$/,
];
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

async function beginnerRun(
  page: Page,
  url: string,
  { guess, mistake }: { guess: string; mistake: string },
) {
  await page.clock.install();
  await page.goto(url);
  const notNow = page.getByRole("region", { name: "A tour of the lab" }).getByRole("button", {
    name: "Not now",
  });
  await expect(notNow).toBeVisible();
  await notNow.click();

  const report = page.getByRole("link", { name: "Open your report" });
  const coach = page.locator("[data-bench-coach]");
  const take = page.getByRole("button", { name: "Take this reading" });
  let stepNow = "";
  const pressedOnce = new Set<string>();
  let waited = 0;
  let madeMistake = false;
  for (let turn = 0; turn < 1500 && !(await report.isVisible()); turn++) {
    const label =
      (await page
        .getByText(/^Step \d+ of 10 · /)
        .first()
        .textContent()) ?? "";
    if (label !== stepNow) {
      stepNow = label;
      pressedOnce.clear();
    }
    // The coach's note, if this step has one (looked up without waiting for it).
    const noteBox = page.locator("[data-next-reading]");
    // The note can go between the count and the read (the step moved on): then there is none.
    const note = (await noteBox.count())
      ? ((await noteBox
          .first()
          .textContent({ timeout: 1_000 })
          .catch(() => "")) ?? "")
      : "";
    // While the thermometer still rises, the beginner reads it too soon: the coach marks it at once.
    if (
      !madeMistake &&
      label.endsWith("Measure") &&
      (await take.isVisible()) &&
      /Watch|wait/i.test(note)
    ) {
      madeMistake = true;
      await take.click();
      await expect(coach.getByText(mistake)).toBeVisible();
      expect(await serious(page)).toEqual([]);
      continue;
    }

    const fix = page.getByRole("button", { name: "Fix it for me" });
    const lit = page.locator('button[aria-current="step"]:not(nav button)');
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
    } else if (label.endsWith("Measure") && /Watch|wait/i.test(note)) {
      // The coach says to wait: the mixture's time moves on.
      waited = 0;
      await page.clock.runFor(2000);
      continue;
    } else {
      const go = await firstVisible(
        GO_ON.filter((name) => typeof name !== "string" || !pressedOnce.has(name)).map((name) =>
          page.getByRole("button", typeof name === "string" ? { name, exact: true } : { name }),
        ),
      );
      if (!go) {
        if (++waited > 40)
          throw new Error(`Stuck at ${stepNow}: nothing on screen says what to do next`);
        await page.clock.runFor(250);
        continue;
      }
      waited = 0;
      const name = (await go.textContent())?.trim() ?? "";
      if (ONCE.has(name)) pressedOnce.add(name);
      await go.click();
    }
    await page.clock.runFor(300);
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
  await expectMeasureFramed(page, /^Step 5, Measure: the thermometer in the calorimeter$/);
  const tiles = page.getByRole("region", { name: "Your readings" });
  await expect(tiles).toBeVisible();
  await expect(tiles).toContainText("Measured so far");
  const changed = page.getByRole("region", { name: "What changed" });
  await expect(changed).toBeVisible();
  // The hot solid is one run: there is nothing before it to compare with yet.
  if (url.endsWith("-solid")) await expect(changed).toContainText("Your first reading");
  else await expect(changed).not.toContainText("Your first reading");
  const tile = tiles.locator(":scope > div");
  if (url.endsWith("-solid")) {
    // The solid stays weighed when the calorimeter is emptied, and its mass cannot change: m is
    // never shown as set but not measured.
    await page.getByRole("button", { name: "Empty the calorimeter for another run" }).click();
    await expect(tile.first()).toContainText("reading 1");
    await expect(tiles).not.toContainText("set, not yet measured");
  } else {
    // Set, not yet measured: a new volume of cold water in the calorimeter shows in amber in the
    // first tile, the others "measure it", until the student measures it.
    // The run may have left the calorimeter empty already; if not, the student empties it.
    const empty = page.getByRole("button", { name: "Empty the calorimeter for the next volume" });
    if (await empty.isVisible()) await empty.click();
    await page.getByRole("button", { name: "Pour into the calorimeter" }).click();
    await expect(tile.first()).toContainText("set, not yet measured");
    await expect(tiles.getByText("measure it", { exact: true })).toHaveCount(3);
    await expect(changed).toContainText("Measure again to find out what that does");
  }
  expect(await serious(page)).toEqual([]);

  // Review (FixExperiment board): the run's result is there, and the screen passes axe.
  await page.goto(`${url}/review`);
  await expect(page.getByRole("heading", { name: "What went wrong in this run" })).toBeVisible();
  await expect(page.locator("main .font-mono.text-xl").first()).not.toHaveText("–");
  expect(await serious(page)).toEqual([]);

  // Lesson details (LessonDetails board): every goal ticked itself on the way.
  await expectGoalsTicked(page, url.split("/").at(-1)!, 4, "measure");
  expect(await serious(page)).toEqual([]);
}

test("a beginner on Auto mixes hot and cold water and reports W using only the coach's guidance", async ({
  page,
}) => {
  await beginnerRun(page, `${WEB}/lab/method-of-mixtures`, {
    guess: "It gets larger",
    mistake: "The thermometer is still rising",
  });
});

test("a beginner on Auto drops in the hot solid and reports c using only the coach's guidance", async ({
  page,
}) => {
  await beginnerRun(page, `${WEB}/lab/method-of-mixtures-solid`, {
    guess: "The solid's temperature falls more",
    mistake: "The reading has not fallen yet",
  });
});
