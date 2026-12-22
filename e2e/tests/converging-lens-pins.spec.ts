import { expect, test, type Page } from "@playwright/test";

import { finish } from "./finish";
import {
  continueToMeasure,
  nearPlace,
  pickApparatus,
  PINS,
  readingRows,
  toBuild as toBench,
  type,
} from "./lens-walk";
import { serious } from "./ohms-walk";
import { setHelp, setSwitch } from "./room";
import { drawForMe, guide, openAxes } from "./desk";

/*
 * The converging lens with two pins, steps 1 to 5: the approved board "The converging lens: two
 * pins and no parallax". Setting the pins' tips level, the check, and finding the place of no
 * parallax with the search pin, with every view from the lens model.
 */
const verdict = (page: Page) => page.locator("[data-parallax]");

/** Through the Introduction and the shelf to the bench. */
async function toBuild(page: Page) {
  await toBench(page, "pins");
  await pickApparatus(page, "pins");
}

/** Lower the object pin's tip onto the lens's axis: it starts 4 mm above. */
async function levelTips(page: Page) {
  const box = page.getByRole("textbox", { name: "Object pin's tip, above the axis" });
  await expect(box).toHaveValue("4");
  await type(page, "Object pin's tip, above the axis", 0, 0);
}

/** The search pin moved to where the coach says there is no parallax. */
async function findNoParallax(page: Page, lensCm: number) {
  const at = await nearPlace(page);
  await type(page, "Search pin, on the scale", at);
  await expect(verdict(page)).toHaveAttribute("data-parallax", "none");
  return Number((at - lensCm).toFixed(1));
}

test("the student levels the tips, the check passes, and the search pin finds no parallax", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await toBuild(page);
  // The object pin's tip starts off the axis: the coach says so on finishing.
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "The tips are not level" }).first(),
  ).toBeVisible();
  await levelTips(page);
  await expect(page.getByText(/Both tips are level with the lens's centre/)).toBeVisible();
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();

  // Far from the image there is parallax; at the right place, none.
  await expect(verdict(page)).toHaveAttribute("data-parallax", "seen");
  const y = await findNoParallax(page, 30);
  // Near the image of every lens the seed can build (f = 15.0 cm, 2% either way); the exact
  // place is checked against the model in packages/experiments.
  expect(y).toBeLessThan(65);
  expect(y).toBeGreaterThan(52);
  await expect(
    page.getByRole("img", { name: /^Centre: the image's tip and the search pin's tip together/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(readingRows(page)).toHaveCount(1);
  await expect(readingRows(page).first()).toContainText("20.0");
  await page.getByRole("button", { name: "Finish measuring" }).click();
  await expect(page.getByText("Step 4 of 8 · Tabulate")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tabulate your readings" })).toBeVisible();
});

/** Through Measure at Auto, with a reading at each of the question's distances. */
async function measureAll(page: Page, xs: number[]) {
  await toBuild(page);
  await setHelp(page, "Auto");
  await levelTips(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  // The object pin stays at 10.0 cm; the lens is set for each x, then the search pin is found.
  for (const x of xs) {
    const rows = await readingRows(page).count();
    await type(page, "Lens, on the scale", 10 + x);
    await expect(page.locator("[data-next-reading]")).toContainText("move the search pin");
    await findNoParallax(page, 10 + x);
    await page.getByRole("button", { name: "Take this reading" }).click();
    await expect(readingRows(page)).toHaveCount(rows + 1);
    await expect(readingRows(page).last()).toContainText(`${x}.0`);
  }
  await finish(page, "Finish measuring", "Step 4 of 8 · Tabulate");
  // With nothing in the table yet there is nothing to finish: it would leave no graph.
  await expect(page.getByRole("button", { name: "Finish tabulating" })).toBeDisabled();
  await expect(page.getByText("Put your readings in the table first")).toBeVisible();
  await page.getByRole("button", { name: "Standard" }).click();
  await page.getByRole("button", { name: "Fill in my readings" }).click();
  await finish(page, "Finish tabulating", "Step 5 of 8 · Plot");
}

test("at Auto the whole two-pin lab runs: four readings, the table, xy against (x + y), and f from its slope", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(180_000);
  await measureAll(page, [20, 30, 40, 50]);
  await expect(page.getByText(/A graph of xy against \(x \+ y\)/)).toBeVisible();
  await drawForMe(page);
  await finish(page, "Finish plotting", "Step 6 of 8 · Analyse");

  // f is the slope. The lens is 15.0 cm, 2% either way, and the walk takes the first place of no
  // parallax it finds, anywhere in a 7 to 8 mm stretch, as a student may: so f is within about 7%.
  // The exact place is checked against the model in packages/experiments.
  const read = async (id: string) =>
    Number((await page.locator(`[data-answer="${id}"]`).textContent())!.split(" ")[0]);
  const [slope, f] = [await read("slope"), await read("f")];
  expect(f).toBeCloseTo(slope, 6);
  expect(f).toBeGreaterThan(14.0);
  expect(f).toBeLessThan(16.0);
  await expect(page.locator('[data-answer="f"]')).toContainText("cm");
  await finish(page, "Finish analysing", "Step 7 of 8 · Your notes");

  await expect(page.getByRole("textbox", { name: "Your conclusion" })).toHaveValue(
    new RegExp(`^The focal length of the lens was found to be ${f.toFixed(1)} cm\\.`),
  );
  await page.getByRole("button", { name: "Write the report" }).click();
  await expect(page.getByText("Step 8 of 8 · Report")).toBeVisible();

  // Step 10: the report, written from this run.
  await page.getByRole("link", { name: "Open your report" }).click();
  await expect(page).toHaveURL(/\/lab\/converging-lens-pins\/report$/);
  const paper = page.getByRole("region", { name: "Report preview" });
  await expect(
    paper.getByText(
      "The converging lens: two pins: the focal length of a converging lens by no parallax",
    ),
  ).toBeVisible();
  await expect(
    paper.getByText(/^Fig\. 1 The object pin P₁, the lens L and the search pin P₂/),
  ).toBeVisible();
  await expect(paper.getByRole("img", { name: /the optical bench with two pins/ })).toBeVisible();
  await expect(paper.getByRole("table")).toContainText("50.0");
  await expect(paper.getByText(new RegExp(`^f = slope = ${f.toFixed(1)} cm$`))).toBeVisible();
  await expect(
    paper.getByText(/^I set the tips of the object and search pins level with the axis/),
  ).toBeVisible();
  await expect(paper.getByText(/^The tips seem to stay together over about/)).toBeVisible();
});

test("plotting y against x is caught, and the analysis asks for xy against (x + y)", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(120_000);
  // Two readings, in the order the coach asks for them.
  await measureAll(page, [20, 30]);
  await openAxes(page);
  const column = (axis: string) =>
    guide(page).getByRole("group", { name: axis }).getByLabel("Plot");
  await column("Across (x)").selectOption({ label: "x/cm" });
  await column("Up (y)").selectOption({ label: "y/cm" });
  await expect(
    page.getByRole("status").filter({ hasText: "Plot xy against (x + y)" }).first(),
  ).toBeVisible();
  await drawForMe(page);
  await page.getByRole("button", { name: "Finish plotting" }).click();
  await page.getByRole("button", { name: "Finish plotting" }).click();
  await expect(page.getByText("Step 6 of 8 · Analyse")).toBeVisible();
  await expect(page.getByText(/Your graph is y against x/)).toBeVisible();
});

test("a reading with parallax left is caught at once, with which way to move the pin", async ({
  page,
}) => {
  await toBuild(page);
  await levelTips(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  await type(page, "Search pin, on the scale", 30 + 52);
  await expect(verdict(page)).toHaveAttribute("data-parallax", "seen");
  await page.getByRole("button", { name: "Take this reading" }).click();
  const coach = page.locator("[data-bench-coach]");
  await expect(coach.getByText("There is still parallax")).toBeVisible();
  await expect(coach.getByText(/nearer the lens than the image/)).toBeVisible();
  await expect(readingRows(page)).toHaveCount(0);
});

test("the eye off the lens's axis is marked, and the coach brings it level", async ({ page }) => {
  await toBuild(page);
  await levelTips(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  await type(page, "Eye height", 6, 0);
  const coach = page.locator("[data-bench-coach]");
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "Take this reading" }).click();
    await expect(coach.getByText("Your eye is off the lens's axis")).toBeVisible();
  }
  await coach.getByRole("button", { name: "Fix it for me" }).click();
  await expect(page.getByRole("textbox", { name: "Eye height" })).toHaveValue("0");
});

test("with the object pin inside the focal length there is no image to find", async ({ page }) => {
  await toBuild(page);
  await levelTips(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  await type(page, "Lens, on the scale", 22);
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(page.locator("[data-bench-coach]").getByText("No image to find")).toBeVisible();
});

test("the two-pin bench has no serious accessibility issues, building and measuring", async ({
  page,
}) => {
  await toBench(page, "pins");
  expect(await serious(page)).toEqual([]);
  await pickApparatus(page, "pins");
  expect(await serious(page)).toEqual([]);
  await levelTips(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  await expect(verdict(page)).toBeVisible();
  expect(await serious(page)).toEqual([]);
});

test("no sideways scrolling at phone width in the two-pin lab", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Phone layout");
  await page.goto(PINS);
  await expect(page.getByText("Step 1 of 8 · Introduction")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
});

test("with the uncertainty layer on, the table, graph, f and the report carry uncertainties", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(180_000);
  // The switch is remembered on the device, so it is turned on before the walk begins.
  await page.goto(PINS);
  await setSwitch(page, "Uncertainties");
  await measureAll(page, [20, 30, 40, 50]);
  await page
    .getByRole("button", { name: /Tabulate/ })
    .first()
    .click();

  // Each reading on the rule: ± half its 0.1 cm.
  const results = page.getByRole("region", { name: "Results table" });
  await expect(results.locator('[data-uncertainty="x"]')).toHaveText("± 0.05");
  await page.getByRole("button", { name: /Plot/ }).first().click();
  await drawForMe(page);
  await expect(page.locator('[data-graph="error-bars"]')).toHaveCount(1);
  await page.getByLabel("Draw the steepest and least steep lines through the error bars").check();
  await expect(page.locator('[data-graph="worst-lines"] line')).toHaveCount(2);
  await drawForMe(page);
  await finish(page, "Finish plotting", "Step 6 of 8 · Analyse");

  await expect(page.getByText(/^Least squares: the slope ± /)).toBeVisible();
  await page.getByLabel("f, your value").fill("15.0");
  await page.getByLabel("The uncertainty in f").fill("9");
  await expect(page.getByRole("status").filter({ hasText: "more than twice" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await serious(page)).toEqual([]);

  // The university report carries f with its uncertainty.
  await page.goto(`${PINS}/report`);
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("button", { name: "University", exact: true })
    .click();
  const paper = page.getByRole("region", { name: "Report preview" });
  await expect(
    paper.getByText(/^f = [\d.]+ ± [\d.]+ cm, an uncertainty of [\d.]+ %\.$/),
  ).toBeVisible();
});
