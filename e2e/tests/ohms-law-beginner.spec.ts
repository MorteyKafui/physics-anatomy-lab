import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { continueToMeasure, DIAGRAM, serious, wire } from "./ohms-walk";
import { expectGoalsTicked } from "./lesson";
import { expectBenchLabels, expectMeasureFramed } from "./step-camera";
import { firstVisible } from "./first-visible";

/**
 * The bar for the lab (docs/planning/lab-overhaul-plan.md), for Ohm's law: someone who knows no
 * physics finishes the practical on Auto, Question to Report, using only what the coach shows
 * them.
 *
 * So this run never names a part, a terminal or a jockey position. At every turn it does only what
 * the screen points to: the shelf tile, terminal or button the coach lights (marked as the current
 * step), "Fix it for me" when the coach offers it, and the step's own button to go on. A beginner
 * who guesses at Predict guesses the first answer. On the way it makes the mistake beginners make
 * most, a lead to the wrong end of the wire, and lets the coach put it right.
 */

const OHMS = `${WEB}/lab/ohms-law`;

test.describe.configure({ timeout: 360_000 });

/** The step's own buttons to go on, the one that does the most for a beginner first. */
const GO_ON = [
  "Next part",
  "Got it: on to Predict",
  "Start wiring",
  "Done, take the readings",
  "Standard",
  "Fill in my readings",
  "Carry on as it is",
  /^Continue to /,
  /^Finish (building|measuring|tabulating|plotting|analysing)$/,
  // Check found something: the coach sends the beginner back to put it right.
  "Back to the bench",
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

/** The mistake: the jockey's lead taken to Q instead of P, twice, as a stuck beginner might. */
async function wrongLeadTwice(page: Page) {
  const terminal = (t: string) => page.locator(`[data-terminal-button="${t}"]`);
  const coach = page.locator("[data-bench-coach]");
  for (let i = 0; i < 2; i++) {
    await terminal("jockey").click();
    await terminal("wire.Q").click();
    // Marked at once, on the bench, with the reason.
    await expect(coach.getByText("The jockey's lead goes to Q")).toBeVisible();
    await expect(page.locator('[data-lead="jockey~wire.Q"][data-mark="wrong"]')).toHaveCount(1);
    if (i === 0) {
      // Show me: the right lead is drawn for them, then the wrong one comes off.
      await coach.getByRole("button", { name: "Show me" }).click();
      await expect(page.locator('[data-ghost-lead="jockey~wire.P"]')).toHaveCount(1);
      await coach.getByRole("button", { name: "Take the lead off" }).click();
      await expect(page.locator('[data-lead="jockey~wire.Q"]')).toHaveCount(0);
    }
  }
  // The second try: the coach offers to fix it.
  await expect(coach.getByText("Second try. You can let the coach fix it.")).toBeVisible();
  expect(await serious(page)).toEqual([]);
}

test("a beginner on Auto wires, measures and reports Ohm's law using only the coach's guidance", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(OHMS);
  const notNow = page.getByRole("region", { name: "A tour of the lab" }).getByRole("button", {
    name: "Not now",
  });
  await expect(notNow).toBeVisible();
  await notNow.click();

  const report = page.getByRole("link", { name: "Open your report" });
  let stepNow = "";
  const pressedOnce = new Set<string>();
  let waited = 0;
  let madeMistake = false;
  // Two sets of readings, PJ up and then down, as the book takes them.
  for (let turn = 0; turn < 600 && !(await report.isVisible()); turn++) {
    const label =
      (await page
        .getByText(/^Step \d+ of 10 · /)
        .first()
        .textContent()) ?? "";
    if (label !== stepNow) {
      stepNow = label;
      pressedOnce.clear();
    }
    // A step's panel loads just after the step opens, while its Finish button is there already:
    // pressed too soon, Tabulate ends with no table, and Review has no E to show. A beginner
    // waits for the panel to come.
    await expect(page.getByText("Opening this step…")).toHaveCount(0);
    const fix = page.getByRole("button", { name: "Fix it for me" });
    // What the coach lights: the next shelf tile, terminal or button (not the step strip).
    const lit = page.locator('button[aria-current="step"]:not(nav button)');
    const litTerminal = page.locator('button[data-terminal-button][aria-current="step"]');
    const predict = page.getByRole("button", { name: "It rises" });
    const action = await firstVisible([fix, lit]);
    // The first terminal the coach lights is the first lead: here the beginner makes the classic
    // mistake instead. Looked for after the button to press, never before it: the bench loads on
    // its own time, and one that arrived in between had its lit terminal pressed, so the mistake
    // began with a lead already in hand.
    if (!madeMistake && action && (await firstVisible([litTerminal]))) {
      madeMistake = true;
      await wrongLeadTwice(page);
      continue;
    }
    if (action) {
      await action.click();
    } else if (
      (await predict.isVisible()) &&
      (await page.getByRole("button", { name: "Continue to Build" }).isDisabled())
    ) {
      // Predict: a guess, the first answer offered.
      await predict.click();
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
  await expect(page).toHaveURL(`${OHMS}/report`);

  // Live tiles and What changed (LiveTiles board): back at Measure, the run's own readings,
  // and what changed between the last two.
  await page.goto(OHMS);
  await page
    .getByRole("button", { name: /^\d+ Measure( Done)?$/ })
    .first()
    .click();
  // The view follows the step (StepCamera board): Measure opens framed on its parts.
  await expectMeasureFramed(page, /^Step 5, Measure: the key, the meters and the jockey$/);
  // Right and wrong on the bench, Tricky and the step times (GoodBadLabels board).
  await expectBenchLabels(page);
  const tiles = page.getByRole("region", { name: "Your readings" });
  await expect(tiles).toBeVisible();
  await expect(tiles).toContainText("Measured so far");
  const changed = page.getByRole("region", { name: "What changed" });
  await expect(changed).toBeVisible();
  await expect(changed).not.toContainText("Your first reading");
  expect(await serious(page)).toEqual([]);

  // Review (FixExperiment board): the run's result is there, and the screen passes axe.
  await page.goto(`${OHMS}/review`);
  await expect(page.getByRole("heading", { name: "What went wrong in this run" })).toBeVisible();
  await expect(page.locator("main .font-mono.text-xl").first()).not.toHaveText("–");
  expect(await serious(page)).toEqual([]);

  // Lesson details (LessonDetails board): every goal ticked itself on the way.
  await expectGoalsTicked(page, "ohms-law", 4, "build");
  expect(await serious(page)).toEqual([]);
});

test("a meter joined backwards is safe: its needle kicks back and the coach puts it right", async ({
  page,
}) => {
  await page.goto(OHMS);
  await page.getByRole("button", { name: "Continue to Predict" }).click();
  await page.getByRole("button", { name: "It falls" }).click();
  await page.getByRole("button", { name: "Continue to Build" }).click();
  await wire(
    page,
    DIAGRAM.map(([a, b]) => [
      a === "V+" ? "V-" : a === "V-" ? "V+" : a,
      b === "V+" ? "V-" : b === "V-" ? "V+" : b,
    ]),
  );
  await page.getByRole("button", { name: "Finish building" }).click();
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  await page.getByRole("button", { name: "Close the key" }).click();
  const card = page.locator('[data-backwards="voltmeter"]');
  await expect(card.getByText("The voltmeter is the wrong way round")).toBeVisible();
  await expect(page.getByText("The needle is hard against the stop below zero")).toBeVisible();
  expect(await serious(page)).toEqual([]);
  await card.getByRole("button", { name: "Fix it for me" }).click();
  await expect(
    page.getByText("The coach swapped the leads on the voltmeter's terminals."),
  ).toBeAttached();
  await expect(card).toHaveCount(0);
  await page.getByRole("button", { name: "Close the key" }).click();
  await expect(page.getByText("The needle is hard against the stop below zero")).toHaveCount(0);
});
