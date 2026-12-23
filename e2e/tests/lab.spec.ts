import AxeBuilder from "@axe-core/playwright";
import { benchPeriod, countFromOneErrorPercent, wideSwing } from "@pa/experiments";
import { expect, test, type Page, type Locator } from "@playwright/test";
import { WEB } from "../playwright.config";
import {
  finishPlotting,
  lengthBox,
  onToMeasure,
  pastIntro,
  pickApparatus,
  setLengthCm,
} from "./walk";
import {
  closeWindow,
  openSettings,
  setHelp,
  setSwitch,
  settings,
  throughIntroduction,
} from "./room";
import { drawForMe, guide, openAxes, paper, plotAsTold, pressAt, shownTarget } from "./desk";

const LAB = `${WEB}/lab/simple-pendulum`;

// These walk the lab from Build to Plot, so they get longer than the default 30 s.
test.describe.configure({ timeout: 60_000 });

const BUILD_ORDER = [
  ["Base plate", "Put the base plate on the bench"],
  ["Retort stand rod", "Put the retort stand rod into the base plate"],
  ["Boss and clamp", "Put the boss and clamp on the rod"],
  ["Split cork", "Put the split cork in the clamp jaw"],
  ["Thread", "Put the thread in the split cork"],
  ["Bob", "Put the bob on the end of the thread"],
  ["Stopwatch", "Put the stopwatch on the bench beside the stand"],
] as const;

/** Open a fresh attempt on Build, the pendulum lab's first step, at the parts tray. */
async function toBuild(page: Page) {
  // A fake clock: the bench only moves when the test says, so "the same pass" is exact.
  await page.clock.install();
  await page.goto(LAB);
  await pastIntro(page);
  await expect(page.getByRole("heading", { name: "Set up the pendulum" })).toBeVisible();
}

const tray = (page: Page) => page.getByRole("region", { name: "Parts tray" });
const trayPart = (page: Page, part: string) =>
  tray(page).getByRole("button", { name: new RegExp(`^${part}`) });

/** Pick a part from the tray and choose its slot, as a tap or a keyboard user would. */
async function put(page: Page, part: string, slot: string) {
  await trayPart(page, part).click();
  await page.getByRole("button", { name: slot }).click();
}

/** Build everything, but tie the thread round the clamp arm (the catalogue's mistake). */
async function buildWithThreadOnClamp(page: Page) {
  for (const [part, slot] of BUILD_ORDER.slice(0, 4)) await put(page, part, slot);
  await put(page, "Thread", "Put the thread round the clamp arm");
  for (const [part, slot] of BUILD_ORDER.slice(5)) await put(page, part, slot);
}

/** Build the bench the right way round and walk on to Measure. */
async function toMeasure(page: Page) {
  await toBuild(page);
  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  await page.getByRole("button", { name: "Finish building" }).click();
  await onToMeasure(page);
  await expect(page.getByRole("heading", { name: "Time 20 oscillations" })).toBeVisible();
}

/** Start the stopwatch and count the starting pass as "one" (the plan's off-track mistake). */
async function timeCountingFromOne(page: Page) {
  // Stop time between Start and the first Count, so they fall on exactly the same pass.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Count a pass" }).click();
  await page.clock.runFor(2000);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
}

async function seriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

test("opens a fresh attempt on step 1 and walks to Measure", async ({ page }) => {
  await page.goto(LAB);
  await expect(page.getByRole("heading", { level: 1, name: "Simple pendulum" })).toBeVisible();
  await expect(page.getByText("Step 1 of 8 · Introduction")).toBeVisible();
  await throughIntroduction(page);
  // The shelf: a wrong pick goes back with its reason; building opens once every part is picked.
  await page.locator('button[data-shelf="spring"]').click();
  await expect(page.getByText("Spiral spring went back on the shelf")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to building" })).toBeDisabled();
  await pickApparatus(page);
  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  // The set-up is checked as it is built: every line ticked, and the lab goes on to Measure.
  await expect(page.locator('[data-check][data-ok="true"]')).toHaveCount(4);
  await expect(page.getByText("Everything is right. Next, take the readings.")).toBeVisible();
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
});

test("the bench is built part by part, each resting on the one before", async ({ page }) => {
  await toBuild(page);
  const bench = page.getByRole("img", { name: /^(The bench is empty|On the bench)/ });
  await expect(bench).toHaveAccessibleName("The bench is empty.");
  await expect(page.getByRole("button", { name: "Finish building" })).toBeDisabled();
  await expect(trayPart(page, "Boss and clamp")).toContainText("Needs the retort stand rod first");
  await trayPart(page, "Boss and clamp").click();
  await expect(tray(page).getByRole("status")).toHaveText(
    "The boss and clamp needs the retort stand rod on the bench first.",
  );

  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  await expect(bench).toHaveAccessibleName(/the bob and the stopwatch\.$/);
  await expect(page.getByRole("button", { name: "Finish building" })).toBeEnabled();

  // Taking the rod off takes everything resting on it back to the tray.
  await tray(page).getByRole("button", { name: "Take off the retort stand rod" }).click();
  await expect(tray(page).getByRole("status")).toHaveText(
    "Back in the tray: the retort stand rod, the boss and clamp, the split cork, the thread and the bob.",
  );
  await expect(page.getByRole("button", { name: "Finish building" })).toBeDisabled();
});

test("a part dragged from the tray snaps into place on the bench", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "Mouse drag; the phone places by tapping");
  await toBuild(page);
  const figure = (await page.getByRole("img", { name: "The bench is empty." }).boundingBox())!;
  const from = (await trayPart(page, "Base plate").boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  // Over the bench, the slot the part can go to lights up.
  await page.mouse.move(figure.x + figure.width / 2, figure.y + figure.height / 2, { steps: 8 });
  const slot = page.locator('circle[data-bench-slot="bench"]');
  await expect(slot).toBeVisible();
  // Drop a little off the slot: it snaps.
  const at = (await slot.boundingBox())!;
  const to = { x: at.x + at.width / 2 + 8, y: at.y + at.height / 2 - 6 };
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await expect(tray(page).getByRole("status")).toHaveText("You put the base plate on the bench.");

  // Dropped far from anywhere it fits, a part goes back to the tray.
  const rod = (await trayPart(page, "Retort stand rod").boundingBox())!;
  await page.mouse.move(rod.x + rod.width / 2, rod.y + rod.height / 2);
  await page.mouse.down();
  await page.mouse.move(figure.x + 10, figure.y + 10, { steps: 8 });
  await page.mouse.up();
  await expect(tray(page).getByRole("status")).toHaveText(
    "That is not a place for the retort stand rod, so it went back in the tray.",
  );
});

test("building works from the keyboard, and M turns on the magnifier", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "Keyboard shortcuts are for desktop");
  await toBuild(page);
  await trayPart(page, "Base plate").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Put the base plate on the bench" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(trayPart(page, "Retort stand rod")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(tray(page).getByRole("status")).toHaveText(
    "Back in the tray: the retort stand rod.",
  );
  await expect(trayPart(page, "Retort stand rod")).toBeFocused();

  await page.keyboard.press("m");
  await expect(page.getByRole("button", { name: "Magnifier" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("[data-magnifier]")).toBeVisible();
  await page.keyboard.press("m");
  await expect(page.locator("[data-magnifier]")).toHaveCount(0);
});

test("a thread tied round the clamp is caught when building ends, and can be let through", async ({
  page,
}) => {
  await toBuild(page);
  await buildWithThreadOnClamp(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  const card = page.getByRole("status").filter({ hasText: "The thread is tied round the clamp" });
  await expect(card).toBeVisible();

  await card.getByRole("button", { name: "Show me" }).click();
  await expect(page.locator('circle[data-bench-slot="cork"]')).toBeVisible();

  // Findings never block a step (allowed mistakes): the student may carry on as it is.
  await page.getByRole("button", { name: "Carry on as it is" }).click();
  await onToMeasure(page);
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
});

test("the coach marks a wrong action on the bench at once, and fixes it from the second try", async ({
  page,
}) => {
  await toBuild(page);
  for (const [part, slot] of BUILD_ORDER.slice(0, 4)) await put(page, part, slot);
  await put(page, "Thread", "Put the thread round the clamp arm");
  // Marked at once: the card beside the bench and a red ring where the thread was tied.
  const card = page.locator("[data-bench-coach]");
  await expect(card).toContainText("The thread is tied round the clamp");
  await expect(page.locator('circle[data-wrong="clamp-arm"]')).toBeVisible();
  await expect(card.getByRole("button", { name: "Fix it for me" })).toHaveCount(0);
  for (const [part, slot] of BUILD_ORDER.slice(5)) await put(page, part, slot);
  // The second try, at Finish building: now the coach offers to fix it.
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(card).toContainText("Second try. You can let the coach fix it.");
  await card.getByRole("button", { name: "Fix it for me" }).click();
  await expect(page.locator('circle[data-wrong="clamp-arm"]')).toHaveCount(0);
  await expect(tray(page).getByRole("status")).toContainText("The coach put the thread");
  // Said while the stand is being built: finishing goes on to Measure, and it goes with Build.
  await expect(page.getByText("Everything is right. Next, take the readings.")).toBeVisible();
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
});

test("taking the thread off clears the coach's card", async ({ page }) => {
  await toBuild(page);
  await buildWithThreadOnClamp(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await page.getByRole("button", { name: "Take the thread off", exact: true }).click();
  await expect(page.getByText("The thread is tied round the clamp")).toHaveCount(0);
  await expect(tray(page).getByRole("status")).toHaveText(
    "Back in the tray: the thread and the bob.",
  );
});

test("counting from one is caught, with the size of the error worked out from the physics", async ({
  page,
}) => {
  await toMeasure(page);
  await timeCountingFromOne(page);
  const card = page.getByRole("status").filter({ hasText: 'You said "one" on the first pass' });
  await expect(card).toBeVisible();
  // Rule 1: the percentage is computed by packages/experiments from packages/physics.
  await expect(card).toContainText(`about ${countFromOneErrorPercent(9.81)}% too high`);
  await expect(card).toContainText("times 19 swings");
});

test("a swing pulled too wide is a safe failure: the coach explains it, and fixes it", async ({
  page,
}) => {
  await toMeasure(page);
  const pull = page.getByRole("textbox", { name: "Pull the bob aside" });
  await pull.fill("30");
  await pull.press("Enter");
  // Time all 20 oscillations properly, counting each pass, so only the wide swing is wrong.
  const T = benchPeriod(9.81, 0.8, 30);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let k = 0; k < 20; k++) {
    await page.clock.runFor(T * 1000);
    await page.getByRole("button", { name: "Count a pass" }).click();
  }
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  const card = page.getByRole("status").filter({ hasText: "the swing is too wide" });
  await expect(card).toBeVisible();
  // Rule 1: the percentage comes from packages/experiments, worked out from the exact period.
  const [f] = wideSwing.check({
    timing: { startedAt: 0, counts: [], stoppedAt: 36 },
    period: 0,
    g: 9.81,
    amplitudeDeg: 30,
    length: 0.8,
  });
  await expect(card).toContainText(`${String(f?.params?.percent)}% longer`);
  // One timing is one try: the first wide swing is not a second try.
  await expect(card).not.toContainText("Second try");
  await card.getByRole("button", { name: "Pull it aside 8° and time again" }).click();
  await expect(pull).toHaveValue("8");
});

test("a reading survives a reload, and Reset and try again removes it", async ({ page }) => {
  await toMeasure(page);
  await timeCountingFromOne(page);
  await expect(page.getByText(/^Readings: 0\.800 m: \d+\.\d{2} s$/)).toBeVisible();

  await page.reload();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
  await expect(page.getByText(/^Readings: 0\.800 m: \d+\.\d{2} s$/)).toBeVisible();

  await timeCountingFromOne(page);
  await page.getByRole("button", { name: "Reset and try again" }).click();
  await expect(page.getByText(/^Readings: 0\.800 m: \d+\.\d{2} s$/)).toBeVisible();
  await expect(page.getByText(/^Readings: .*, /)).toHaveCount(0);
});

test("the step strip opens only steps the student has reached", async ({ page }) => {
  await page.goto(LAB);
  const strip = page.getByRole("navigation", { name: "Stages" });
  await expect(strip.getByRole("button", { name: /Measure/ })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await strip.getByRole("button", { name: /Measure/ }).click({ force: true });
  await expect(page.getByText("Step 1 of 8 · Introduction")).toBeVisible();
});

test("the stopwatch works from the keyboard", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "Keyboard shortcuts are for desktop");
  await toMeasure(page);
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("s");
  await page.keyboard.press(" ");
  await page.clock.runFor(1000);
  await page.keyboard.press("s");
  await expect(page.getByText(/^Readings: 0\.800 m: \d+\.\d{2} s$/)).toBeVisible();
});

test("building, with a part in hand and the coach speaking, has no serious accessibility issues", async ({
  page,
}) => {
  await toBuild(page);
  await buildWithThreadOnClamp(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await tray(page).getByRole("button", { name: "Take off the bob" }).click();
  await trayPart(page, "Bob").click();
  await page.clock.resume(); // axe uses the page's timers
  expect(await seriousViolations(page)).toEqual([]);
});

test("the lab, mid-measurement with the coach speaking, has no serious accessibility issues", async ({
  page,
}) => {
  await toMeasure(page);
  await timeCountingFromOne(page);
  await expect(page.getByRole("status").first()).toBeVisible();
  await page.clock.resume(); // axe uses the page's timers
  expect(await seriousViolations(page)).toEqual([]);
});

test("no sideways scrolling at phone width, building or measuring", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Phone layout");
  const sideways = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  await toBuild(page);
  await trayPart(page, "Base plate").click();
  expect(await sideways()).toBe(0);
  await page.getByRole("button", { name: "Put the base plate on the bench" }).click();
  for (const [part, slot] of BUILD_ORDER.slice(1)) await put(page, part, slot);
  await page.getByRole("button", { name: "Finish building" }).click();
  expect(await sideways()).toBe(0);
});

/** Time 20 oscillations that take `seconds` on the fake clock. */
async function timeFor(page: Page, seconds: number) {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(seconds * 1000);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
}

/** Measure twice at 0.800 m and twice at 0.850 m, then go on to Tabulate. */
async function toTabulate(page: Page) {
  await toMeasure(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await timeFor(page, 2);
  await timeFor(page, 2);
  await setLengthCm(page, 85);
  await timeFor(page, 2.2);
  await timeFor(page, 2.2);
  await page.getByRole("button", { name: "Finish measuring" }).click();
  await expect(page.getByText("Step 4 of 8 · Tabulate")).toBeVisible();
}

const results = (page: Page) => page.getByRole("region", { name: "Results table" });
const cell = (page: Page, row: number, head: string) =>
  results(page).getByRole("textbox", { name: `Row ${row}, ${head}`, exact: true });

/** The help level is chosen on the desktop header; the phone keeps the default (Auto). */
async function chooseHelp(page: Page, level: "Auto" | "Check my work" | "On my own") {
  test.skip(test.info().project.name === "phone", "The help level is set on desktop");
  await setHelp(page, level);
}

test("the pendulum is timed at several lengths, each reading keeping its length", async ({
  page,
}) => {
  await toMeasure(page);
  // The precise control: typed, nudged by 0.1 cm and 1 cm, moved by arrow keys, snapped to 0.1 cm.
  await expect(lengthBox(page)).toHaveValue("80.0");
  await setLengthCm(page, 84.96);
  await expect(lengthBox(page)).toHaveValue("85.0");
  await page.getByRole("button", { name: "−0.1 cm" }).click();
  await expect(lengthBox(page)).toHaveValue("84.9");
  await lengthBox(page).press("Shift+ArrowUp");
  await expect(lengthBox(page)).toHaveValue("85.9");
  await setLengthCm(page, 80);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await timeFor(page, 2);
  await setLengthCm(page, 85);
  await timeFor(page, 2.2);
  await expect(
    page.getByText(/^Readings: 0\.800 m: \d+\.\d{2} s · 0\.850 m: \d+\.\d{2} s$/),
  ).toBeVisible();
  // The readings table opened at the first reading, one row per length.
  await expect(page.locator("[data-readings-table] tbody tr")).toHaveCount(2);
  await page.reload();
  await expect(lengthBox(page)).toHaveValue("85.0");
});

test("before the first reading, a drill on the stopwatch and on reading the rule without parallax", async ({
  page,
}) => {
  await toBuild(page);
  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  await page.getByRole("button", { name: "Finish building" }).click();
  const drill = page.locator("[data-skill-drill]");
  await expect(drill.getByRole("heading", { name: "Practise the skill first" })).toBeVisible();
  // The stopwatch: its reading, written to the least count, or not.
  const shown = (
    await drill.getByRole("img", { name: "The stopwatch's display" }).innerText()
  ).trim();
  const answer = drill.getByLabel("What does the stopwatch read?");
  await answer.fill(shown.slice(0, -1));
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Right value, now write it to the least count")).toBeVisible();
  await answer.fill(shown);
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Right, to the least count")).toBeVisible();
  // The rule: read with the eye above, the coach says so; level, it counts.
  await drill.getByRole("tab", { name: "Read a metre rule without parallax" }).click();
  const rule = drill.getByLabel("What does the rule read at the mark?");
  await rule.fill("40.0");
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Your eye is not level with the mark")).toBeVisible();
  await drill.getByRole("button", { name: "Eye level" }).click();
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Right, and read without parallax")).toBeVisible();
  await page.getByRole("button", { name: "Done, take the readings" }).click();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
});

test("the coach names the next reading, and warns when every reading is at one length", async ({
  page,
}) => {
  await toMeasure(page);
  const next = page.locator("[data-next-reading]");
  await expect(next).toContainText("Next: set l to 0.850 m");
  await setLengthCm(page, 85);
  await expect(next).toContainText("Time it at 0.850 m: timing 1 of 2");
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await timeFor(page, 2.2);
  await expect(next).toContainText("timing 2 of 2");
  await timeFor(page, 2.2);
  await expect(next).toContainText("Next: set l to");
  await timeFor(page, 2.2);
  await expect(page.getByText("Every reading so far is at 0.850 m")).toBeVisible();
});

test("at Auto the standard table fills in the readings and works out t, T and T²", async ({
  page,
}) => {
  await toTabulate(page);
  await results(page).getByRole("button", { name: "Standard" }).click();
  await expect(results(page).getByRole("columnheader")).toHaveText([
    /^l\/m/,
    /^t₁\/s/,
    /^t₂\/s/,
    /^t\/s/,
    /^T\/s/,
    /^T²\/s²/,
    /Remove row/,
  ]);
  await results(page).getByRole("button", { name: "Fill in my readings" }).click();
  await expect(cell(page, 1, "l/m")).toHaveValue("0.800");
  await expect(cell(page, 2, "l/m")).toHaveValue("0.850");
  await expect(cell(page, 1, "t₁/s")).toHaveValue(/^\d+\.\d{2}$/);
  // The worked-out cells are shown, not typed: the mean to one more place, T and T² to 4 figures.
  await expect(results(page).getByRole("row").nth(1)).toContainText(/\d+\.\d{3}/);
  await expect(guide(page).getByRole("switch", { name: /^Work out/ })).toBeChecked();
  await expect(guide(page).getByText("Your table is ready to plot.")).toBeVisible();
});

test("the student's own table: from an empty page, a formula by pressing keys, a new unit, and Undo", async ({
  page,
}) => {
  await toTabulate(page);
  await results(page).getByRole("button", { name: "Draw your own" }).click();
  await results(page).getByRole("button", { name: "Start with my readings" }).click();
  await expect(cell(page, 1, "l/m")).toHaveValue("0.800");

  // T² straight from t, its unit found for them, and what the first row gives shown at once.
  await results(page).getByRole("button", { name: "Formula column" }).click();
  const form = guide(page).getByRole("form", { name: "New column" });
  await form.getByLabel("Symbol", { exact: true }).fill("T²");
  const formula = form.getByLabel("Formula", { exact: true });
  const press = (name: string) => form.getByRole("button", { name, exact: true }).click();
  for (const k of ["(", "t", "÷"]) await press(k);
  await expect(formula).toHaveValue("(t÷");
  await formula.press("End");
  await formula.pressSequentially("20");
  await press(")");
  await press("²");
  await expect(formula).toHaveValue("(t÷20)²");
  await expect(form.getByLabel("Unit")).toHaveValue("s²");
  await expect(form).toContainText(/Row 1 gives [\d.]+ s²\./);
  await form.getByRole("button", { name: "Save column" }).click();
  await expect(results(page).getByRole("columnheader", { name: /^T²\/s²/ })).toBeVisible();

  // The length in centimetres: the readings change with it.
  await results(page)
    .getByRole("button", { name: /^l\/m setting/ })
    .click();
  const change = guide(page).getByRole("form", { name: "Change column" });
  await change.getByLabel("Unit").selectOption("cm");
  await change.getByRole("button", { name: "Save column" }).click();
  await expect(cell(page, 1, "l/cm")).toHaveValue("80.0");
  await results(page).getByRole("button", { name: "Undo" }).click();
  await expect(cell(page, 1, "l/m")).toHaveValue("0.800");

  // Enter on the last row adds one, ready to write in.
  const rows = results(page).locator("tbody tr");
  const n = await rows.count();
  await cell(page, n, "l/m").press("Enter");
  await expect(rows).toHaveCount(n + 1);
  await expect(cell(page, n + 1, "l/m")).toBeFocused();
  await results(page).getByRole("button", { name: "Remove row 1", exact: true }).click();
  await expect(cell(page, 1, "l/m")).toHaveValue("0.850");
  await results(page).getByRole("button", { name: "Undo" }).click();
  await expect(cell(page, 1, "l/m")).toHaveValue("0.800");
  await page.clock.resume();
  expect(await seriousViolations(page)).toEqual([]);
});

test("at Check my work each worked-out cell is ticked or flagged with its reason", async ({
  page,
}) => {
  await toTabulate(page);
  await chooseHelp(page, "Check my work");
  await results(page).getByRole("button", { name: "Standard" }).click();
  await cell(page, 1, "l/m").fill("0.800");
  await cell(page, 1, "t₁/s").fill("2.00");
  await cell(page, 1, "t₂/s").fill("2.00");
  await cell(page, 1, "t/s").fill("2.0");
  await cell(page, 1, "T/s").fill("0.1000");
  await cell(page, 1, "T/s").press("Tab");
  // A mean takes one more decimal place than its readings: 2.0 needs three.
  await expect(cell(page, 1, "t/s")).toHaveAttribute("aria-invalid", "true");
  await expect(cell(page, 1, "t/s")).toHaveAccessibleDescription(
    "Row 1, mean t: 2.0 needs 3 decimal places",
  );
  await cell(page, 1, "t/s").fill("2.000");
  await cell(page, 1, "t/s").press("Tab");
  await expect(cell(page, 1, "t/s")).not.toHaveAttribute("aria-invalid", "true");
  await expect(results(page).getByRole("row").nth(1).getByLabel("checked")).toHaveCount(2);

  await cell(page, 1, "T/s").fill("0.2500");
  await cell(page, 1, "T/s").press("Tab");
  await expect(cell(page, 1, "T/s")).toHaveAttribute("aria-invalid", "true");

  // Asked, the coach gives the single most serious problem: one complete row is too few.
  await page.getByRole("button", { name: "Check my table" }).click();
  const card = page.getByRole("status").filter({ hasText: "1 of 5 sets of readings so far" });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Back to Measure" }).click();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
});

test("a table of the student's own design is checked for what it means", async ({ page }) => {
  await toTabulate(page);
  await chooseHelp(page, "Check my work");
  await results(page).getByRole("button", { name: "Draw your own" }).click();
  await expect(results(page)).toContainText("An empty page");

  const addColumn = async (
    button: "Column" | "Formula column",
    symbol: string,
    role: string,
    quantity: string,
    unit: string,
    formula?: string,
  ) => {
    await results(page).getByRole("button", { name: button, exact: true }).click();
    const form = guide(page).getByRole("form", { name: "New column" });
    await form.getByLabel("Symbol", { exact: true }).fill(symbol);
    await form.getByLabel("What goes in it").selectOption({ label: role });
    await form.getByLabel("Quantity").selectOption({ label: quantity });
    await form.getByLabel("Unit").selectOption({ label: unit });
    if (formula !== undefined) await form.getByLabel("Formula", { exact: true }).fill(formula);
    return form;
  };
  const save = (form: Awaited<ReturnType<typeof addColumn>>) =>
    form.getByRole("button", { name: "Save column" }).click();

  await save(await addColumn("Column", "l", "A setting you choose", "Length", "cm"));
  await save(await addColumn("Column", "t", "A reading", "Time", "s"));
  // A formula may only use the table's own columns.
  const bad = await addColumn(
    "Formula column",
    "T",
    "Worked out by a formula",
    "Time",
    "s",
    "t / n",
  );
  await expect(bad).toContainText("Your table has no column called n.");
  await expect(bad.getByRole("button", { name: "Save column" })).toBeDisabled();
  await bad.getByLabel("Formula", { exact: true }).fill("t / 20");
  await save(bad);
  // A heading without its unit is flagged on the heading itself.
  await save(
    await addColumn(
      "Formula column",
      "T²",
      "Worked out by a formula",
      "Time squared",
      "No unit yet",
      "T²",
    ),
  );
  await expect(results(page).getByRole("columnheader", { name: /^T²/ })).toContainText(
    "Add the unit to T²: T²/s²",
  );

  // Selecting the reading column lets it be repeated: t becomes t₁ and t₂ with their mean.
  await results(page)
    .getByRole("button", { name: /^t\/s reading ?, change this column$/ })
    .click();
  await guide(page).getByRole("button", { name: "Add a repeat beside it" }).click();
  await expect(results(page).getByRole("columnheader")).toHaveText([
    /^l\/cm/,
    /^t₁\/s/,
    /^t₂\/s/,
    /^t\/s/,
    /^T\/s/,
    /^T²/,
    /Remove row/,
  ]);
});

test("tabulating, with cells flagged and the coach speaking, has no serious accessibility issues", async ({
  page,
}) => {
  await toTabulate(page);
  await chooseHelp(page, "Check my work");
  await results(page).getByRole("button", { name: "Standard" }).click();
  await cell(page, 1, "t/s").fill("35,9O");
  await cell(page, 1, "t/s").press("Tab");
  await page.getByRole("button", { name: "Check my table" }).click();
  await page.clock.resume();
  expect(await seriousViolations(page)).toEqual([]);
});

test("no sideways scrolling at phone width while tabulating, even with a cell flagged", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "Phone layout");
  await toTabulate(page);
  await results(page).getByRole("button", { name: "Standard" }).click();
  await cell(page, 1, "t₁/s").fill("35,9O");
  await cell(page, 1, "t₁/s").press("Tab");
  await expect(cell(page, 1, "t₁/s")).toHaveAttribute("aria-invalid", "true");
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sideways).toBe(0);
});

/** Tabulate at Auto from the Measure readings, carry on, and arrive at Plot. */
async function toPlot(page: Page) {
  await toTabulate(page);
  await results(page).getByRole("button", { name: "Standard" }).click();
  await results(page).getByRole("button", { name: "Fill in my readings" }).click();
  await expect(cell(page, 2, "l/m")).toHaveValue("0.850");
  await page.getByRole("button", { name: "Finish tabulating" }).click();
  await page.getByRole("button", { name: "Carry on as it is" }).click();
  await expect(page.getByText("Step 5 of 8 · Plot")).toBeVisible();
}

const graph = guide;
const sheetSvg = paper;
const clickAt = pressAt;

/**
 * At Check my work nothing is worked out for the student, so plot l against the first timing,
 * which the table holds as typed, on scales that use the sheet well.
 */
async function againstFirstTiming(page: Page) {
  // Two timings this far apart need the longer way up: the paper is turned to suit the graph.
  const wide = page.locator('[data-graph-stage="landscape"]');
  if (await wide.isVisible()) {
    await graph(page).getByRole("button", { name: "Turn the paper" }).click();
    await expect(wide).toHaveCount(0);
  }
  const across = graph(page).getByRole("group", { name: "Across (x)" });
  const up = graph(page).getByRole("group", { name: "Up (y)" });
  // Each change is waited for, so the next one (and any click) builds on the sheet as shown.
  const choose = async (select: ReturnType<Page["getByLabel"]>, value: string) => {
    await select.selectOption(value);
    await expect(select).toHaveValue(value);
  };
  await up.getByLabel("Plot").selectOption({ label: "t₁/s" });
  await expect(graph(page).getByText(/A graph of t₁ against l/)).toBeVisible();
  await choose(across.getByLabel("2 cm stands for"), "0.01");
  await choose(across.getByLabel("Starts at"), "0.8");
  await choose(up.getByLabel("2 cm stands for"), "0.02");
  // The y axis starts at the highest whole division at or below the smallest timing.
  const firstTiming = async (row: number) => {
    const text = await graph(page)
      .getByRole("button", { name: new RegExp(`^Row ${row}: `) })
      .getAttribute("aria-label");
    return Number(/, ([\d.]+)/.exec(text ?? "")![1]);
  };
  const lowest = Math.min(await firstTiming(1), await firstTiming(2));
  await choose(
    up.getByLabel("Starts at"),
    String(Number((Math.floor(lowest / 0.02 + 1e-9) * 0.02).toPrecision(10))),
  );
}

const checksRow = (page: Page, part: string) =>
  graph(page)
    .getByText(new RegExp(`^${part}: `))
    .locator("..");

test("at Auto the student plots, told where a cross belongs, how far out one is, and which way to turn the line", async ({
  page,
}) => {
  await toPlot(page);
  const says = page.locator("#graph-status");
  await expect(says).toContainText(/^Point 1 of 2\. Go along to l = 0\.80/);
  // Nothing is drawn for them, and there is nothing to finish yet.
  await expect(sheetSvg(page).locator('[data-graph="points"] > g')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Finish plotting" })).toBeDisabled();

  // A cross in the wrong place is not taken: the lab says how far out it is, in small squares.
  await openAxes(page);
  const [, x, y] = /l = ([\d.]+) m, then up to T² = ([\d.]+)/.exec((await says.textContent())!)!;
  const across = graph(page).getByRole("group", { name: "Across (x)" });
  const square = Number(await across.getByLabel("2 cm stands for").inputValue()) / 10;
  await clickAt(page, Number(x) + 2 * square, Number(y));
  await expect(says).toContainText("2 small squares too far right");
  await expect(sheetSvg(page).locator('[data-graph="points"] > g')).toHaveCount(0);

  await plotAsTold(page);
  await expect(says).toContainText("Your line is balanced");
  await expect(sheetSvg(page).locator('[data-graph="points"] > g')).toHaveCount(2);
  await expect(sheetSvg(page).locator('[data-graph="line"]')).toBeVisible();
  // The line is theirs, so it is drawn as theirs; the triangle on it is the lab's.
  await expect(sheetSvg(page).locator('[data-graph="line"]')).not.toHaveAttribute(
    "stroke-dasharray",
    /./,
  );
  await expect(sheetSvg(page).locator('[data-graph="triangle"]')).toBeVisible();
  await expect(graph(page).getByText(/^A \(/)).toBeVisible();
  await expect(graph(page).getByText("Fig. 2  A graph of T² against l")).toBeVisible();
  await expect(page.getByRole("button", { name: "Finish plotting" })).toBeEnabled();
});

test("Draw it for me finishes the graph, says so, and rubs out again", async ({ page }) => {
  await toPlot(page);
  await drawForMe(page);
  await expect(graph(page).getByText("The lab drew part of this graph")).toBeVisible();
  await expect(sheetSvg(page).locator('[data-graph="points"] > g')).toHaveCount(2);
  for (let i = 0; i < 3; i += 1) await graph(page).getByRole("button", { name: "Rub out" }).click();
  await expect(sheetSvg(page).locator('[data-graph="points"] > g')).toHaveCount(0);
  await expect(page.locator("#graph-status")).toContainText("Point 1 of 2");
});

test("the paper fills the stage, turns on its side, and has a magnifier that follows", async ({
  page,
}, info) => {
  await toPlot(page);
  const stage = page.locator("[data-graph-stage]");
  if (info.project.name !== "phone") {
    await expect(stage).toHaveAttribute("data-graph-stage", "landscape");
    const [s, p] = [(await stage.boundingBox())!, (await sheetSvg(page).boundingBox())!];
    // As large as the stage lets it be: it meets the stage's edges one way or the other.
    expect(Math.max(p.width / s.width, p.height / s.height)).toBeGreaterThan(0.99);
    const [, , mm] = (await sheetSvg(page).getAttribute("viewBox"))!.split(" ").map(Number);
    // A small square is wide enough to see and to press, even on this short screen.
    expect((2 * p.width) / mm!).toBeGreaterThan(5.5);
    await sheetSvg(page).hover({ position: { x: p.width / 2, y: p.height / 2 } });
    await expect(page.locator("[data-loupe]")).toBeVisible();
    await graph(page).getByRole("button", { name: "Magnifier" }).click();
    await sheetSvg(page).hover({ position: { x: p.width / 3, y: p.height / 2 } });
    await expect(page.locator("[data-loupe]")).toHaveCount(0);
  }
  const was = await stage.getAttribute("data-graph-stage");
  await graph(page).getByRole("button", { name: "Turn the paper" }).click();
  await expect(stage).not.toHaveAttribute("data-graph-stage", was!);
  await drawForMe(page);
  await expect(page.getByRole("button", { name: "Finish plotting" })).toBeEnabled();
});

test("at Check my work the student plots, draws the line and the triangle, and each is checked", async ({
  page,
}) => {
  await toPlot(page);
  await chooseHelp(page, "Check my work");
  await againstFirstTiming(page);
  await expect(checksRow(page, "Scales")).toContainText("fine");

  // Where each row belongs, as the points list reads it off the table.
  const coords = async (row: number) => {
    const text = await graph(page)
      .getByRole("button", { name: new RegExp(`^Row ${row}: `) })
      .getAttribute("aria-label");
    const [, x, y] = /: ([\d.]+), ([\d.]+)/.exec(text ?? "")!;
    return { x: Number(x), y: Number(y) };
  };
  const p1 = await coords(1);
  const p2 = await coords(2);
  const slope = (p2.y - p1.y) / (p2.x - p1.x);
  await clickAt(page, p1.x, p1.y);
  await expect(checksRow(page, "Points")).toContainText("1 of 2 points plotted");
  await clickAt(page, p2.x, p2.y);
  await expect(checksRow(page, "Points")).toContainText("fine");

  await graph(page).getByRole("button", { name: "Draw the line" }).click();
  await clickAt(page, p1.x, p1.y);
  await clickAt(page, p2.x, p2.y);
  await expect(sheetSvg(page).locator('[data-graph="line"]')).toBeVisible();

  // A triangle squeezed between the points is too small, and its corners sit on them.
  await graph(page).getByRole("button", { name: "Slope triangle" }).click();
  await clickAt(page, p1.x, p1.y);
  await clickAt(page, p1.x + 0.01, p1.y + slope * 0.01);
  await expect(checksRow(page, "Slope triangle")).toContainText(
    /spans only|sits on a plotted point/,
  );
  await expect(graph(page).getByText(/^C \(/)).toBeVisible();

  await page.getByRole("button", { name: "Check my graph" }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: /triangle/ })
      .first(),
  ).toBeVisible();
});

test("a line half drawn is let go when the student goes back to plotting a row", async ({
  page,
}) => {
  await toPlot(page);
  await chooseHelp(page, "Check my work");
  await againstFirstTiming(page);
  const begun = sheetSvg(page).locator('[data-graph="begun"]');
  await graph(page).getByRole("button", { name: "Draw the line" }).click();
  await sheetSvg(page).click({ position: { x: 120, y: 120 } });
  await expect(begun).toHaveCount(1);
  await graph(page)
    .getByRole("button", { name: /^Row 1: / })
    .click();
  await expect(begun).toHaveCount(0);
  await expect(graph(page).getByRole("button", { name: "Plot points" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("points can be plotted from the keyboard", async ({ page }) => {
  test.skip(test.info().project.name === "phone", "Keyboard plotting is for desktop");
  await toPlot(page);
  await chooseHelp(page, "Check my work");
  await graph(page)
    .getByRole("group", { name: "Up (y)" })
    .getByLabel("Plot")
    .selectOption({ label: "t₁/s" });
  await sheetSvg(page).focus();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowUp");
  await page.keyboard.press("Enter");
  await expect(graph(page).locator('[data-point="1"]')).toContainText("plotted");
  await expect(sheetSvg(page)).toHaveAccessibleName("Graph sheet: 1 of 2 points plotted");
});

test("the graph is drawn in colour or black and white, and the choice is remembered", async ({
  page,
}) => {
  await toPlot(page);
  await drawForMe(page);
  const mono = graph(page).getByRole("button", { name: "Black and white" });
  await mono.click();
  await expect(mono).toHaveAttribute("aria-pressed", "true");
  await expect(sheetSvg(page).locator('[data-graph="line"]')).toHaveAttribute(
    "stroke",
    "var(--pa-graph-mono-fit)",
  );
  await page.reload();
  await expect(graph(page).getByRole("button", { name: "Black and white" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("plotting, with the checks showing, has no serious accessibility issues", async ({ page }) => {
  await toPlot(page);
  await chooseHelp(page, "Check my work");
  await againstFirstTiming(page);
  await clickAt(page, 0.8, 2.0);
  await page.getByRole("button", { name: "Check my graph" }).click();
  await page.clock.resume();
  expect(await seriousViolations(page)).toEqual([]);
});

test("no sideways scrolling at phone width on the graph sheet", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Phone layout");
  await toPlot(page);
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sideways).toBe(0);
});

test("a finger places the cross, moves it by buttons and puts it down; so with the line", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "A touch screen");
  await toPlot(page);
  const says = page.locator("#graph-status");
  const put = page.getByRole("button", { name: "Put it here" });
  await expect(put).toBeDisabled();
  const half = (way: string) =>
    page.getByRole("button", { name: `Half a small square ${way}`, exact: true });
  for (const n of [1, 2]) {
    await expect(says).toContainText(`Point ${n} of 2`);
    await page.getByRole("button", { name: "Show me where" }).click();
    const box = (await (await shownTarget(page)).boundingBox())!;
    // A fingertip lands a little off, and nothing is put down until the student says so.
    await page.touchscreen.tap(box.x + box.width / 2 + 5, box.y + box.height / 2 - 5);
    await expect(put).toBeEnabled();
    await expect(sheetSvg(page).locator('[data-graph="points"] > g')).toHaveCount(n - 1);
    for (let press = 0; press < 30; press += 1) {
      await put.click();
      const said = (await says.textContent()) ?? "";
      if (!said.includes("Not quite")) break;
      for (const [far, way] of [
        [/([\d.]+|half a) small squares? too far right/, "left"],
        [/([\d.]+|half a) small squares? too far left/, "right"],
        [/([\d.]+|half a) small squares? too high/, "down"],
        [/([\d.]+|half a) small squares? too low/, "up"],
      ] as const) {
        const by = far.exec(said)?.[1];
        if (!by) continue;
        for (let i = 0; i < (by === "half a" ? 1 : Number(by) * 2); i += 1) await half(way).click();
      }
    }
    await expect(sheetSvg(page).locator('[data-graph="points"] > g')).toHaveCount(n);
  }
  // The line: each end dragged near a cross, then moved by the buttons, the end the lab names.
  const touch = await page.context().newCDPSession(page);
  const middle = async (at: Locator) => {
    const b = (await at.boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const from = await middle(page.locator(`[data-line-end="${side}"]`));
    const to = await middle(sheetSvg(page).locator('[data-graph="points"] > g').nth(i));
    const send = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[],
    ) => touch.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    await send("touchStart", [from]);
    await send("touchMove", [{ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }]);
    await send("touchMove", [to]);
    await send("touchEnd", []);
  }
  for (let press = 0; press < 200; press += 1) {
    if (await page.locator('[data-graph-task="done"]').isVisible()) break;
    const move = /The (left|right) end is too (high|low)/.exec((await says.textContent()) ?? "");
    if (!move) continue;
    await page
      .getByRole("button", { name: `${move[1] === "left" ? "Left" : "Right"} end` })
      .click();
    await half(move[2] === "high" ? "down" : "up").click();
  }
  await expect(says).toContainText("Your line is balanced");
});

/** Plot, by asking the lab to draw it, carry on, and arrive at Analyse. */
async function toAnalyse(page: Page) {
  await toPlot(page);
  await finishPlotting(page);
}

const working = (page: Page) => page.getByRole("region", { name: "Your calculation" });

/** The slope the student's own triangle gives, to 3 significant figures, from the working. */
async function slopeFromWorking(page: Page) {
  const line = await working(page)
    .getByText(/^= [-\d.]+ ⁄ [-\d.]+ =/)
    .textContent();
  const [, rise, run] = /= ([-\d.]+) ⁄ ([-\d.]+)/.exec(line ?? "")!;
  return Number(rise) / Number(run);
}

test("at Auto the slope and g are worked out for you, the book's way", async ({ page }) => {
  await toAnalyse(page);
  await expect(working(page).getByText(/^slope = CB ⁄ AC = \(/)).toBeVisible();
  await expect(working(page).locator('[data-answer="slope"]')).toHaveText(/ s² m⁻¹$/);
  await expect(working(page).locator('[data-answer="g"]')).toHaveText(/ m s⁻²$/);
  await expect(working(page).getByText("Worked out for you")).toBeVisible();
  await expect(working(page)).toContainText("stays hidden until you have read your feedback");
});

test("at Check my work each answer is checked for value, unit and significant figures", async ({
  page,
}) => {
  await toAnalyse(page);
  await chooseHelp(page, "Check my work");
  const slope = await slopeFromWorking(page);
  const value = working(page).getByRole("textbox", { name: "Value of the slope" });
  const unit = working(page).getByRole("textbox", { name: "Unit of the slope" });
  const marks = (text: string) => working(page).getByText(text, { exact: true }).locator("..");

  // The catalogue's mistake: two significant figures and no unit.
  await value.fill(slope.toPrecision(2));
  await value.press("Enter");
  await expect(marks("value right")).toHaveClass(/text-ok/);
  await expect(marks("3 s.f.")).toHaveClass(/text-warn/);
  await expect(marks("unit given")).toHaveClass(/text-warn/);

  await value.fill(slope.toPrecision(3));
  await value.press("Enter");
  await unit.fill("s^2/m");
  await unit.press("Enter");
  await expect(marks("3 s.f.")).toHaveClass(/text-ok/);
  await expect(marks("unit given")).toHaveClass(/text-ok/);

  // g is checked against the student's own slope; a wrong one is flagged with its reason.
  const g = working(page).getByRole("textbox", { name: "Value of g" });
  await g.fill("1.00");
  await g.press("Enter");
  await working(page).getByRole("textbox", { name: "Unit of g" }).fill("m s⁻²");
  await working(page).getByRole("textbox", { name: "Unit of g" }).press("Enter");
  await page.getByRole("button", { name: "Check my working" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Your g, 1.00, does not follow from your working" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show me where" }).click();
  await expect(g).toBeFocused();

  // The working survives a reload.
  await page.reload();
  await expect(working(page).getByRole("textbox", { name: "Unit of the slope" })).toHaveValue(
    "s^2/m",
  );
});

test("the calculator works with units and says when a sum has no meaning", async ({ page }) => {
  await toAnalyse(page);
  const input = page.getByRole("textbox", { name: "Calculation, with units" });
  await input.fill("4 pi^2 / (4.03 s^2 m^-1)");
  await page.getByRole("button", { name: "Work it out" }).click();
  await expect(page.getByText("= 9.80 m s⁻²")).toBeVisible();
  await expect(page.getByText("Your measured values allow 3 significant figures.")).toBeVisible();
  await input.fill("2 m + 3 s");
  await page.getByRole("button", { name: "Work it out" }).click();
  await expect(
    page.getByText("You cannot add or take away quantities with different units."),
  ).toBeVisible();
});

test("analysing, with answers marked, has no serious accessibility issues", async ({ page }) => {
  await toAnalyse(page);
  await chooseHelp(page, "Check my work");
  const value = working(page).getByRole("textbox", { name: "Value of the slope" });
  await value.fill("4.0");
  await value.press("Enter");
  await page.getByRole("button", { name: "Check my working" }).click();
  await page.clock.resume();
  expect(await seriousViolations(page)).toEqual([]);
});

test("one skill can be given its own help level while the rest follow the overall one", async ({
  page,
}) => {
  test.skip(test.info().project.name === "phone", "The help levels are set on desktop");
  await toAnalyse(page);
  await expect(working(page).getByText("Worked out for you")).toBeVisible();
  await openSettings(page);
  await page.getByText("Different help for each skill").click();
  await page
    .getByRole("combobox", { name: "Calculations" })
    .selectOption({ label: "Check my work" });
  await closeWindow(page);
  // Calculations now ask the student; the overall help level is still Auto.
  await expect(working(page).getByRole("textbox", { name: "Value of the slope" })).toBeVisible();
  await openSettings(page);
  await expect(settings(page).getByRole("radio", { name: /^Auto/ })).toBeChecked();
  await page.reload();
  await expect(working(page).getByRole("textbox", { name: "Value of the slope" })).toBeVisible();
});

test("formulas are typeset, and each symbol opens its card", async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole("tab", { name: "Explanation" }).click();
  await expect(page.getByRole("math", { name: "Formula: T = 2π sqrt(l / g)" })).toBeVisible();
  await page.getByRole("button", { name: "What is T?" }).first().click();
  const card = page.getByRole("dialog");
  await expect(card).toContainText("Period");
  await expect(card).toContainText("SI unit: s");
  // Its typical size comes from the bench's own periods, to two figures.
  await expect(card).toContainText(/\d\.\d s to \d\.\d s on this bench/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "What is g?" }).first().click();
  // The accepted value stays hidden until the student has read their feedback.
  await expect(page.getByRole("dialog")).toContainText("Hidden until you have read your feedback");
});

test("units that are not SI say what they are in SI, and a formula's units are checked", async ({
  page,
}) => {
  await toTabulate(page);
  await results(page).getByRole("button", { name: "Draw your own" }).click();
  const add = async (button: "Column" | "Formula column") => {
    await results(page).getByRole("button", { name: button, exact: true }).click();
    return guide(page).getByRole("form", { name: "New column" });
  };
  let form = await add("Column");
  await form.getByLabel("Symbol", { exact: true }).fill("l");
  await form.getByLabel("What goes in it").selectOption({ label: "A setting you choose" });
  await form.getByLabel("Quantity").selectOption({ label: "Length" });
  await form.getByLabel("Unit").selectOption({ label: "cm" });
  await expect(form).toContainText("1 cm = 0.01 m");
  await form.getByRole("button", { name: "Save column" }).click();
  await expect(results(page).getByRole("columnheader", { name: /^l\/cm/ })).toContainText(
    "1 cm = 0.01 m",
  );

  form = await add("Column");
  await form.getByLabel("Symbol", { exact: true }).fill("t");
  await form.getByLabel("Quantity").selectOption({ label: "Time" });
  await form.getByRole("button", { name: "Save column" }).click();

  // T = t / 20 headed in metres: the units do not balance, and the editor says so.
  form = await add("Formula column");
  await form.getByLabel("Symbol", { exact: true }).fill("T");
  await form.getByLabel("Quantity").selectOption({ label: "Length" });
  await form.getByLabel("Formula", { exact: true }).fill("t / 20");
  await expect(form).toContainText("T = t / 20 works out in s, not m");
  await form.getByLabel("Quantity").selectOption({ label: "Time" });
  await expect(form).not.toContainText("works out in");
});

test("a symbol card open over the lab has no serious accessibility issues", async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole("tab", { name: "Explanation" }).click();
  await page.getByRole("button", { name: "What is l?" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
});

async function turnSoundOn(page: Page) {
  await setSwitch(page, "Sound");
}
const caption = (page: Page) => page.getByRole("status", { name: "What the coach says" });

test("sound is off until turned on; then every line is captioned, and the choice is kept", async ({
  page,
}) => {
  await page.goto(LAB);
  await pastIntro(page);
  await expect(page.getByText("Step 2 of 8 · Build")).toBeVisible();
  await expect(caption(page)).toHaveCount(0);
  await turnSoundOn(page);
  await expect(caption(page)).toContainText("Set up the pendulum.");
  await page.reload();
  await expect(caption(page)).toBeVisible();
});

test("the count-along says 0 at the start and counts each oscillation", async ({ page }) => {
  await toMeasure(page);
  await turnSoundOn(page);
  await expect(caption(page)).toContainText("Time 20 oscillations");
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(caption(page)).toHaveText("0");
  // "1" comes at the first pass in the counting direction after Start: between a quarter of a
  // period and a period and a quarter later, depending on where the swing was (T ≈ 1.80 s at
  // 0.800 m). Step until it comes, then one more period gives "2".
  for (let ms = 0; ms < 3000 && (await caption(page).textContent()) !== "1"; ms += 100)
    await page.clock.runFor(100);
  await expect(caption(page)).toHaveText("1");
  // One more period (1.80 s), plus a frame for the count to show, and well short of the next.
  await page.clock.runFor(1900);
  await expect(caption(page)).toHaveText("2");
});

test("the coach says a correction aloud, and its caption shows it", async ({ page }) => {
  await toMeasure(page);
  await turnSoundOn(page);
  await openSettings(page);
  await page.getByRole("checkbox", { name: "Count along while timing" }).uncheck();
  await page.keyboard.press("Escape");
  await timeCountingFromOne(page);
  await expect(caption(page)).toContainText('You said "one" on the first pass');
});

test("the sound settings, open over the lab, have no serious accessibility issues", async ({
  page,
}) => {
  await page.goto(LAB);
  await pastIntro(page);
  await expect(page.getByText("Step 2 of 8 · Build")).toBeVisible();
  await openSettings(page);
  await settings(page).getByRole("switch", { name: "Sound" }).click();
  await expect(page.getByRole("slider", { name: "Coach voice" })).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
});
