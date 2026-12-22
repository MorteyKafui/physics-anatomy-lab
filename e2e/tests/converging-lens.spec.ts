import { expect, test, type Page } from "@playwright/test";

import { finish } from "./finish";
import {
  continueToMeasure,
  LENS,
  nearPlace,
  pickApparatus,
  readingRows,
  toBuild,
  type,
} from "./lens-walk";
import { serious } from "./ohms-walk";

/*
 * The converging lens lab, steps 1 to 5: the approved board "The converging lens: finding the
 * image". Setting up the bench (u = 20.0 cm, the gauze on the axis), the check, and finding the
 * sharp image by moving the screen, with the image from the lens model.
 */
/** Lower the gauze onto the lens's axis: it starts 6 mm above. */
async function centreGauze(page: Page) {
  await expect(page.getByRole("textbox", { name: "Gauze height, above the axis" })).toHaveValue(
    "6",
  );
  await type(page, "Gauze height, above the axis", 0, 0);
}

/** The bench set up: the shelf, the gauze on the axis, Build and Check finished, on to Measure. */
async function toMeasure(page: Page) {
  await pickApparatus(page, "screen");
  await centreGauze(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(page.getByText("Step 4 of 10 · Check")).toBeVisible();
  await continueToMeasure(page);
  await expect(page.getByText("Step 5 of 10 · Measure")).toBeVisible();
}

/** A reading at u: the lens put at 10.0 + u cm, the screen where the coach says it is sharp. */
async function readAt(page: Page, u: number) {
  const rows = await readingRows(page).count();
  await type(page, "Lens, on the scale", 10 + u);
  await expect(page.locator("[data-next-reading]")).toContainText("move the screen");
  await type(page, "Screen, on the scale", await nearPlace(page));
  await expect(page.locator("[data-next-reading]")).toHaveText(
    "The image is sharp. Take the reading.",
  );
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(readingRows(page)).toHaveCount(rows + 1);
  await expect(readingRows(page).last()).toContainText(`${u}.0`);
}

test("the student sets up the bench, the check passes, and the screen finds the sharp image", async ({
  page,
}) => {
  await toBuild(page, "screen");
  await pickApparatus(page, "screen");
  // The gauze starts off the axis: the image sits off the screen's centre, and the coach says so.
  await expect(page.locator("[data-next-step]")).toContainText("below the screen's centre");
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "The gauze and the lens are not on one axis" }),
  ).toBeVisible();
  await centreGauze(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(page.getByText("Step 4 of 10 · Check")).toBeVisible();
  await expect(page.getByText(/The gauze, the lens and the screen are on one axis/)).toBeVisible();
  await continueToMeasure(page);
  await expect(page.getByText("Step 5 of 10 · Measure")).toBeVisible();

  // Short of the image the screen shows it blurred; where the coach says, sharp.
  await expect(page.getByRole("img", { name: /the image is blurred/ })).toBeVisible();
  const at = await nearPlace(page);
  // The sharpest image is short of the thin-lens v by the lens's aberration (brief decision 7):
  // the window is the one LOOK gives for every lens the seed can build.
  const [from, to] = LOOK[20]!;
  expect(at - 30).toBeGreaterThanOrEqual(from);
  expect(at - 30).toBeLessThanOrEqual(to);
  await type(page, "Screen, on the scale", at);
  await expect(page.getByRole("img", { name: /the image is sharp/ })).toBeVisible();
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(readingRows(page)).toHaveCount(1);
  await expect(readingRows(page).first()).toContainText("20.0");
  await page.getByRole("button", { name: "Finish measuring" }).click();
  await expect(page.getByText("Step 6 of 10 · Tabulate")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tabulate your readings" })).toBeVisible();
});

/**
 * Where to look for the sharp image at each u, cm from the lens: around every lens the seed can
 * build (f = 15.0 cm ± 2%), sharpest short of the thin-lens v. Each sharp window is at least
 * 0.5 cm wide and overlaps its range here by more than 0.4 cm, so a 0.4 cm scan cannot miss it
 * (checked with sharpScreenRange over 20,000 seeds).
 */
const LOOK: Record<number, [number, number]> = {
  20: [52.5, 62.5],
  25: [34, 39],
  30: [27.5, 31.5],
  35: [24.2, 27.4],
  40: [22.2, 25],
};

test("at Auto the whole lab runs: five readings, the table, 1/v against 1/u, and f from the intercepts", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(180_000);
  await toBuild(page, "screen");
  await page.getByLabel("Help level").selectOption("auto");
  await toMeasure(page);

  // The ray box stays at 10.0 cm; the lens is set for each u, then the screen finds the image.
  for (const u of [20, 25, 30, 35, 40]) await readAt(page, u);
  await expect(readingRows(page)).toHaveCount(5);
  await finish(page, "Finish measuring", "Step 6 of 10 · Tabulate");

  // With nothing in the table yet there is nothing to finish: it would leave no graph.
  await expect(page.getByRole("button", { name: "Finish tabulating" })).toBeDisabled();
  await expect(page.getByText("Put your readings in the table first")).toBeVisible();
  await page.getByRole("button", { name: "Standard" }).click();
  await page.getByRole("button", { name: "Fill in my readings" }).click();
  await finish(page, "Finish tabulating", "Step 7 of 10 · Plot");

  await expect(page.getByText(/A graph of v⁻¹ against u⁻¹/)).toBeVisible();
  await finish(page, "Finish plotting", "Step 8 of 10 · Analyse");

  // Both intercepts are 1/f, and f from them is the lens's own, a little short (brief, decision 7).
  const read = async (id: string) =>
    Number((await page.locator(`[data-answer="${id}"]`).textContent())!.split(" ")[0]);
  const [m1, m2, f] = [await read("m1"), await read("m2"), await read("f")];
  expect(m1).toBeGreaterThan(0.064);
  expect(m1).toBeLessThan(0.07);
  expect(m2).toBeGreaterThan(0.064);
  expect(m2).toBeLessThan(0.07);
  expect(f).toBeGreaterThan(14.4);
  expect(f).toBeLessThan(15.4);
  await expect(page.locator('[data-answer="f"]')).toContainText("cm");
  await finish(page, "Finish analysing", "Step 9 of 10 · Conclude");

  await expect(page.getByText(`The focal length of the lens is ${f.toFixed(1)} cm.`)).toBeVisible();
  await page.getByRole("button", { name: "Continue to Report" }).click();
  await expect(page.getByText("Step 10 of 10 · Report")).toBeVisible();

  // Step 10: the report, written from this run.
  await page.getByRole("link", { name: "Open your report" }).click();
  await expect(page).toHaveURL(/\/lab\/converging-lens\/report$/);
  const paper = page.getByRole("region", { name: "Report preview" });
  await expect(
    paper.getByText("The converging lens: the focal length of a converging lens"),
  ).toBeVisible();
  await expect(
    paper.getByText(/^Fig\. 1 The ray box R, the lens L and the screen S/),
  ).toBeVisible();
  await expect(paper.getByRole("img", { name: /the optical bench/ })).toBeVisible();
  await expect(paper.getByRole("table")).toContainText("40.0");
  await expect(
    paper.getByText(
      new RegExp(
        `^f = 2 ⁄ \\(m₁ \\+ m₂\\) = 2 ⁄ \\([\\d.]+ cm⁻¹ \\+ [\\d.]+ cm⁻¹\\) = ${f.toFixed(1)} cm$`,
      ),
    ),
  ).toBeVisible();
  await expect(
    paper.getByText(/^I made sure the wire gauze and the lens were on one axis\./),
  ).toBeVisible();
  await expect(
    paper.getByText(/^A real lens bends the light through its edge a little more/),
  ).toBeVisible();
});

test("plotting v against u is caught, and the analysis asks for 1/v against 1/u", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(120_000);
  await toBuild(page, "screen");
  await page.getByLabel("Help level").selectOption("auto");
  await toMeasure(page);
  // Two readings, in the order the coach asks for them.
  for (const u of [20, 25]) await readAt(page, u);
  await finish(page, "Finish measuring", "Step 6 of 10 · Tabulate");
  await page.getByRole("button", { name: "Standard" }).click();
  await page.getByRole("button", { name: "Fill in my readings" }).click();
  await finish(page, "Finish tabulating", "Step 7 of 10 · Plot");

  const column = (axis: string) =>
    page
      .getByRole("region", { name: "Graph sheet" })
      .getByRole("group", { name: axis })
      .getByLabel("Plot");
  await column("Across (x)").selectOption({ label: "u/cm" });
  await column("Up (y)").selectOption({ label: "v/cm" });
  await expect(
    page.getByRole("status").filter({ hasText: "Plot 1/v against 1/u" }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Finish plotting" }).click();
  await page.getByRole("button", { name: "Finish plotting" }).click();
  await expect(page.getByText("Step 8 of 10 · Analyse")).toBeVisible();
  await expect(page.getByText(/Your graph is v against u/)).toBeVisible();
});

test("with the object inside the focal length there is no image, and the coach says why", async ({
  page,
}) => {
  await toBuild(page, "screen");
  await toMeasure(page);
  await type(page, "Lens, on the scale", 22);
  await expect(page.getByRole("img", { name: /no image, only a faint glow/ })).toBeVisible();
  await page.getByRole("button", { name: "Take this reading" }).click();
  // Marked at once, under the bench, with the reason.
  const coach = page.locator("[data-bench-coach]");
  await expect(coach.getByText("No image forms on the screen")).toBeVisible();
  await expect(coach.getByText(/inside its focal length/)).toBeVisible();
  await expect(readingRows(page)).toHaveCount(0);
});

test("a blurred image is marked at once; Show me rings the place, and Fix it for me focuses", async ({
  page,
}) => {
  await toBuild(page, "screen");
  await toMeasure(page);
  const coach = page.locator("[data-bench-coach]");
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(coach.getByText("The image is not sharp yet")).toBeVisible();
  await coach.getByRole("button", { name: "Show me" }).click();
  await expect(page.locator('[data-target="screen"]').first()).toBeAttached();
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(coach.getByText("Second try. You can let the coach fix it.")).toBeVisible();
  expect(await serious(page)).toEqual([]);
  await coach.getByRole("button", { name: "Fix it for me" }).click();
  await expect(page.getByRole("img", { name: /the image is sharp/ })).toBeVisible();
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(readingRows(page)).toHaveCount(1);
});

test("the lens lands exactly on 20.0 cm from the ray box with the precise control", async ({
  page,
}) => {
  await toBuild(page, "screen");
  await pickApparatus(page, "screen");
  await type(page, "Lens, on the scale", 31.7);
  await expect(page.getByText("Lens 20.0 cm from the ray box", { exact: true })).toBeVisible();
  // −1 and −0.1 steps land on the scale's millimetres, with no float dust.
  await page.getByRole("button", { name: "−1 cm", exact: true }).first().click();
  for (let i = 0; i < 7; i++)
    await page.getByRole("button", { name: "−0.1 cm", exact: true }).first().click();
  await expect(page.getByRole("textbox", { name: "Lens, on the scale" })).toHaveValue("30.0");
  await expect(page.locator("[data-next-step]")).not.toContainText("Put the lens at");
});

test("before the first reading, a drill reads the scale under an index point, straight down", async ({
  page,
}) => {
  await toBuild(page, "screen");
  await pickApparatus(page, "screen");
  await type(page, "Gauze height, above the axis", 0, 0);
  await page.getByRole("button", { name: "Finish building" }).click();
  await page.getByRole("button", { name: "Continue to Measure" }).click();
  const drill = page.locator("[data-skill-drill]");
  await expect(
    drill.getByRole("heading", { name: "Read the scale without parallax" }),
  ).toBeVisible();
  // The first place is where the lens stands for u = 20.0 cm: 30.0 cm on the scale.
  const box = drill.getByRole("textbox", { name: "Where on the scale is the index point?" });
  await box.fill("30.0");
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Your eye is to the side")).toBeVisible();
  await drill.getByRole("button", { name: "Straight down" }).click();
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Right, and read without parallax")).toBeVisible();
  expect(await serious(page)).toEqual([]);
  await page.getByRole("button", { name: "Done, take the readings" }).click();
  await expect(page.locator("[data-workspace]")).toBeVisible();
  // Done once on this device, it is not offered again.
  await page.reload();
  await expect(page.locator("[data-workspace]")).toBeVisible();
  await expect(drill).toHaveCount(0);
});

test("holders cannot pass each other on the bench", async ({ page }) => {
  await toBuild(page, "screen");
  await pickApparatus(page, "screen");
  const box = page.getByRole("textbox", { name: "Lens, on the scale", exact: true });
  await box.fill("10.5");
  await box.press("Enter");
  await expect(
    page.getByRole("alert").filter({ hasText: "The holders cannot pass each other on the bench." }),
  ).toBeVisible();
});

test("the lens bench has no serious accessibility issues, building and measuring", async ({
  page,
}) => {
  await toBuild(page, "screen");
  expect(await serious(page)).toEqual([]);
  await pickApparatus(page, "screen");
  expect(await serious(page)).toEqual([]);
  await centreGauze(page);
  await page.getByRole("button", { name: "Finish building" }).click();
  await continueToMeasure(page);
  await expect(page.locator("[data-close-up]")).toBeVisible();
  expect(await serious(page)).toEqual([]);
});

test("no sideways scrolling at phone width in the lens lab", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Phone layout");
  await page.goto(LENS);
  await expect(page.getByText("Step 1 of 10 · Question")).toBeVisible();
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
  await page.goto(LENS);
  await page.getByRole("switch", { name: "Uncertainties" }).click();
  await toBuild(page, "screen");
  await page.getByLabel("Help level").selectOption("auto");
  await toMeasure(page);
  for (const u of [20, 25, 30, 35, 40]) await readAt(page, u);
  await finish(page, "Finish measuring", "Step 6 of 10 · Tabulate");
  await page.getByRole("button", { name: "Standard" }).click();
  await page.getByRole("button", { name: "Fill in my readings" }).click();
  await finish(page, "Finish tabulating", "Step 7 of 10 · Plot");
  // Back to the table for its headings, then on to the graph again.
  await page
    .getByRole("button", { name: /Tabulate/ })
    .first()
    .click();

  // Each reading on the rule: ± half its 0.1 cm.
  const results = page.getByRole("region", { name: "Results table" });
  await expect(results.locator('[data-uncertainty="u"]')).toHaveText("± 0.05");
  await page.getByRole("button", { name: /Plot/ }).first().click();
  await expect(page.locator('[data-graph="error-bars"]')).toHaveCount(1);
  await page.getByLabel("Draw the steepest and least steep lines through the error bars").check();
  await expect(page.locator('[data-graph="worst-lines"] line')).toHaveCount(2);
  await finish(page, "Finish plotting", "Step 8 of 10 · Analyse");

  await expect(page.getByText(/^Least squares: the slope ± /)).toBeVisible();
  await page.getByLabel("f, your value").fill("15.0");
  await page.getByLabel("The uncertainty in f").fill("9");
  await expect(page.getByRole("status").filter({ hasText: "more than twice" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await serious(page)).toEqual([]);

  // The university report carries f with its uncertainty.
  await page.goto(`${LENS}/report`);
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("button", { name: "University", exact: true })
    .click();
  const paper = page.getByRole("region", { name: "Report preview" });
  await expect(
    paper.getByText(/^f = [\d.]+ ± [\d.]+ cm, an uncertainty of [\d.]+ %\.$/),
  ).toBeVisible();
  await expect(
    paper.getByText(/^By least squares, the two intercepts add to m₁ \+ m₂ = /),
  ).toBeVisible();
});
