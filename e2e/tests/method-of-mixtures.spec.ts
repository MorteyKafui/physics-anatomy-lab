import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { finish } from "./finish";
import { pickApparatus, skipDrill } from "./mixtures-walk";
import { serious } from "./ohms-walk";
import { setHelp, setSwitch, throughIntroduction } from "./room";
import { drawForMe, guide, openAxes } from "./desk";

/*
 * The method of mixtures: the approved board "The method of mixtures: reading the
 * highest temperature". Measuring the water, the check, and watching the thermometer rise to its
 * highest after the pour, with every temperature from the heat model. The page's clock is driven
 * by the test, so a minute of the mixture takes no time.
 */
const MIXTURES = `${WEB}/lab/method-of-mixtures`;
const coach = (page: Page) => page.getByRole("complementary", { name: "Coach" });

/** Through the Introduction to the bench. */
async function toBuild(page: Page) {
  await page.clock.install();
  await page.goto(MIXTURES);
  await throughIntroduction(page);
  await pickApparatus(page, "water");
}

/**
 * Pour, and wait until the lab shows the mixture poured: the pour's time is when its event is
 * saved, so the clock is moved on only after that.
 */
async function pour(page: Page) {
  await page.getByRole("button", { name: "Pour the hot water in" }).click();
  await expect(page.getByRole("button", { name: "Take this reading" })).toBeVisible();
}

/** Measure the water as the question sets it: 40 cm³ cold, 50 cm³ hot, eye level, lid on. */
async function fill(page: Page, eye: "Above" | "Level" = "Level") {
  await page.getByRole("button", { name: eye, exact: true }).first().click();
  await expect(page.getByText("40 cm³", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Pour into the calorimeter" }).click();
  await page.getByRole("button", { name: "+10 cm³", exact: true }).click();
  await page.getByRole("button", { name: "Pour into the beaker" }).click();
}

test("before the first reading, a drill reads the thermometer with the eye level", async ({
  page,
}) => {
  await toBuild(page);
  await fill(page);
  await page.getByRole("button", { name: "Put the lid on" }).first().click();
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
  const drill = page.locator("[data-skill-drill]");
  await expect(
    drill.getByRole("heading", { name: "Read the thermometer without parallax" }),
  ).toBeVisible();
  const box = drill.getByRole("textbox", { name: "What does the thermometer read?" });
  // From above, any reading is marked for the eye first.
  await box.fill("20.0");
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Your eye is not level with the mercury")).toBeVisible();
  // Level, a reading far off is not quite right.
  await drill.getByRole("button", { name: "Eye level" }).click();
  await box.fill("99.0");
  await drill.getByRole("button", { name: "Check" }).click();
  await expect(drill.getByText("Not quite")).toBeVisible();
  await page.getByRole("button", { name: "Done, take the readings" }).click();
  await expect(page.locator("[data-workspace]")).toBeVisible();
  await expect(drill).toHaveCount(0);
});

test("the student measures the water, the check passes, and the thermometer rises to its highest", async ({
  page,
}) => {
  await toBuild(page);
  await fill(page);
  await page.getByRole("button", { name: "Put the lid on" }).first().click();
  await expect(page.getByText(/The calorimeter holds 40 cm³ of cold water/)).toBeVisible();
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
  await skipDrill(page);

  // Stir, heat and pour at once; then watch.
  await page.getByRole("button", { name: "Stir", exact: true }).click();
  await page.getByRole("button", { name: "Heat the beaker to 65 °C" }).click();
  await pour(page);
  await expect(page.getByText("Mixing hot and cold water")).toBeVisible();

  await page.clock.fastForward("00:30");
  await expect(page.getByText("Still rising", { exact: true })).toBeVisible();
  await expect(
    coach(page).getByRole("status").filter({ hasText: "It is still rising" }),
  ).toBeVisible();
  // 46.3 °C at 30 s, or 46.4 °C a tick later.
  await expect(page.getByText(/^46\.[34] °C$/).first()).toBeVisible();

  // The model's highest is 47.350 °C at 61 s after the pour: on the edge of rounding, so it shows
  // as 47.4 °C at the peak and 47.3 °C a fifth of a second either side.
  await page.clock.fastForward("00:31");
  await expect(page.getByText("Stopped rising", { exact: true })).toBeVisible();
  await expect(page.getByText(/^The rise T is 47\.([34]) − 28\.0 = 19\.\1 °C\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Take this reading" }).click();
  await expect(
    page.getByText(/^V = 40 cm³: 28\.0 °C to 47\.([34]) °C, a rise of 19\.\1 °C$/),
  ).toBeVisible();
  // Read carefully at the highest, there is nothing to coach.
  await expect(coach(page).getByRole("status")).toHaveCount(0);
});

test("read from above, the cylinder is caught on finishing the build", async ({ page }) => {
  await toBuild(page);
  await fill(page, "Above");
  await page.getByRole("button", { name: "Put the lid on" }).first().click();
  await page.getByRole("button", { name: "Finish building" }).click();
  await expect(
    coach(page)
      .getByRole("status")
      .filter({ hasText: "The measuring cylinder was read at an angle" }),
  ).toBeVisible();
  await expect(page.getByText(/read the measuring cylinder 20° from level/)).toBeVisible();
});

test("not stirred, the hot water stays on top and the coach says what it costs", async ({
  page,
}) => {
  await toBuild(page);
  await fill(page);
  await page.getByRole("button", { name: "Put the lid on" }).first().click();
  await page.getByRole("button", { name: "Finish building" }).click();
  await skipDrill(page);
  await page.getByRole("button", { name: "Heat the beaker to 65 °C" }).click();
  await pour(page);
  await page.clock.fastForward("01:01");
  await expect(page.getByText("Not stirred: the hot water stays on top")).toBeVisible();
  const warning = coach(page)
    .getByRole("status")
    .filter({ hasText: "The mixture is not being stirred" });
  await expect(warning).toBeVisible();
  await expect(warning).toContainText("34.9 °C after 61 s");
  await expect(warning).toContainText("for 8 minutes, and then 1.6 °C lower than stirred");
});

test("the mixtures bench has no serious accessibility issues, building and measuring", async ({
  page,
}) => {
  // Buttons fade between colours as they are pressed; with reduced motion they change at once, so
  // axe measures the colours a student sees, not one caught halfway through a fade.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await toBuild(page);
  await fill(page);
  expect(await serious(page)).toEqual([]);
  await page.getByRole("button", { name: "Put the lid on" }).first().click();
  // The lid's toggle, pressed and still enabled, keeps its contrast.
  expect(await serious(page)).toEqual([]);
  await page.getByRole("button", { name: "Finish building" }).click();
  await skipDrill(page);
  await page.getByRole("button", { name: "Stir", exact: true }).click();
  await page.getByRole("button", { name: "Heat the beaker to 65 °C" }).click();
  await pour(page);
  await page.clock.fastForward("00:30");
  await expect(page.getByText("Still rising", { exact: true })).toBeVisible();
  expect(await serious(page)).toEqual([]);
});

/** Set the measuring cylinder from what it reads to `to` cm³, in 10s. */
async function cylinderTo(page: Page, from: number, to: number) {
  for (let v = from; v !== to; v += to > from ? 10 : -10)
    await page
      .getByRole("button", { name: to > from ? "+10 cm³" : "−10 cm³", exact: true })
      .click();
}

/** Through Measure at Auto, with a careful reading at each volume, to an empty table. */
async function toTabulate(page: Page, volumes: number[]) {
  await toBuild(page);
  await setHelp(page, "Auto");
  await fill(page);
  await page.getByRole("button", { name: "Put the lid on" }).first().click();
  await page.getByRole("button", { name: "Finish building" }).click();
  await skipDrill(page);
  await page.getByRole("button", { name: "Stir", exact: true }).click();
  // The cylinder reads 50 cm³ after the first hot water.
  for (const [i, v] of volumes.entries()) {
    if (i > 0) {
      await page.getByRole("button", { name: "Empty the calorimeter for the next volume" }).click();
      await cylinderTo(page, 50, v);
      await page.getByRole("button", { name: "Pour into the calorimeter" }).click();
      await cylinderTo(page, v, 50);
      await page.getByRole("button", { name: "Pour into the beaker" }).click();
    }
    await page.getByRole("button", { name: "Heat the beaker to 65 °C" }).click();
    await pour(page);
    await page.clock.fastForward("01:01");
    await expect(page.getByText("Stopped rising", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Take this reading" }).click();
    await expect(page.locator("aside ol li").last()).toContainText(`V = ${v} cm³`);
  }
  await finish(page, "Finish measuring", "Step 4 of 8 · Tabulate");
}

/** The same, then the table filled in and finished. */
async function measureAll(page: Page, volumes: number[]) {
  await toTabulate(page, volumes);
  // With nothing in the table yet there is nothing to finish: it would leave no graph.
  await expect(page.getByRole("button", { name: "Finish tabulating" })).toBeDisabled();
  await expect(page.getByText("Put your readings in the table first")).toBeVisible();
  await page.getByRole("button", { name: "Standard" }).click();
  await page.getByRole("button", { name: "Fill in my readings" }).click();
  await finish(page, "Finish tabulating", "Step 5 of 8 · Plot");
}

test("at Auto the whole mixtures lab runs: four mixtures, the table, V against 1/T, and W", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(180_000);
  await measureAll(page, [40, 50, 60, 70]);
  await drawForMe(page);
  await finish(page, "Finish plotting", "Step 6 of 8 · Analyse");

  // Read to 0.1 °C at the highest, the line meets the V axis about 54 cm³ below zero, so W is 3 to
  // 6 cm³ (4.6 cm³ for the 50 g copper calorimeter). The exact numbers are checked against the
  // model in packages/experiments.
  const read = async (id: string) =>
    Number((await page.locator(`[data-answer="${id}"]`).textContent())!.split(" ")[0]);
  const [slope, intercept, W] = [await read("slope"), await read("intercept"), await read("W")];
  expect(slope).toBeGreaterThan(1750);
  expect(slope).toBeLessThan(1900);
  expect(intercept).toBeGreaterThan(-57);
  expect(intercept).toBeLessThan(-52);
  expect(W).toBeCloseTo(-intercept - 50, 1);
  await expect(page.locator('[data-answer="W"]')).toContainText("cm³");
  await finish(page, "Finish analysing", "Step 7 of 8 · Your notes");

  await expect(page.getByRole("textbox", { name: "Your conclusion" })).toHaveValue(
    /^The water equivalent of the calorimeter is/,
  );
  await page.getByRole("button", { name: "Write the report" }).click();
  await expect(page.getByText("Step 8 of 8 · Report")).toBeVisible();

  // Step 10: the report, written from this run.
  await page.getByRole("link", { name: "Open your report" }).click();
  await expect(page).toHaveURL(/\/lab\/method-of-mixtures\/report$/);
  const paper = page.getByRole("region", { name: "Report preview" });
  await expect(
    paper.getByText(
      "The method of mixtures: the water equivalent of a calorimeter by the method of mixtures",
    ),
  ).toBeVisible();
  await expect(paper.getByText(/^Fig\. 1 The calorimeter C in its lagging L/)).toBeVisible();
  await expect(
    paper.getByRole("img", { name: /a copper can of water inside a lagged/ }),
  ).toBeVisible();
  await expect(paper.getByRole("table")).toContainText("70");
  await expect(paper.getByText(/^W = −\(intercept\) − 50 cm³ = /)).toBeVisible();
  await expect(paper.getByText(/^I kept the lid on the lagged calorimeter/)).toBeVisible();
  await expect(paper.getByText(/^Even with the lid on, heat goes to the room/)).toBeVisible();
});

test("the coach names the row a slip in the table is in", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  await toTabulate(page, [40]);
  await page.getByRole("button", { name: "Standard" }).click();
  // On Auto the reading already taken goes into the table by itself: typed at that very moment, 40
  // became 4040.
  await expect(page.getByRole("textbox", { name: "Row 1, V/cm³", exact: true })).toHaveValue("40");
  // The thermometer reads to 0.1 °C, so two decimal places claim more than it shows.
  const rises = ["21.55", "19.62", "18.03", "16.61", "15.42"];
  for (const [i, rise] of rises.entries()) {
    const cell = (heading: string) =>
      page.getByRole("textbox", { name: `Row ${i + 1}, ${heading}`, exact: true });
    await cell("V/cm³").fill(String(40 + 10 * i));
    await cell("T/°C").fill(rise);
    await cell("T/°C").press("Enter");
  }
  await page.getByRole("button", { name: "Finish tabulating" }).click();
  // Both mixtures labs once left the number out of the coach's card: "Row {row}, T: more decimal".
  const card = page.getByRole("status").filter({ hasText: "Your instrument reads T to 1 decimal" });
  await expect(card).toContainText("Row 1, T: more decimal places");
});

test("plotting V against T is caught, and the analysis asks for V against 1/T", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(120_000);
  await measureAll(page, [40, 70]);
  await openAxes(page);
  await guide(page)
    .getByRole("group", { name: "Across (x)" })
    .getByLabel("Plot")
    .selectOption({ label: "T/°C" });
  await expect(
    page.getByRole("status").filter({ hasText: "Plot V against 1/T" }).first(),
  ).toBeVisible();
  await drawForMe(page);
  await page.getByRole("button", { name: "Finish plotting" }).click();
  await page.getByRole("button", { name: "Finish plotting" }).click();
  await expect(page.getByText("Step 6 of 8 · Analyse")).toBeVisible();
  await expect(page.getByText(/Your graph is V against T/)).toBeVisible();
});

test("with the uncertainty layer on, the table, graph, W and the report carry uncertainties", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The help level is set on desktop");
  test.setTimeout(180_000);
  // The switch is remembered on the device, so it is turned on before the walk begins.
  await page.goto(MIXTURES);
  await setSwitch(page, "Uncertainties");
  await measureAll(page, [40, 50, 60, 70]);

  // V on the cylinder, ± half its 1 cm³; T the rise between two readings, ± 0.05 °C each.
  await page
    .getByRole("button", { name: /Tabulate/ })
    .first()
    .click();
  const results = page.getByRole("region", { name: "Results table" });
  await expect(results.locator('[data-uncertainty="V"]')).toHaveText("± 0.5");
  await expect(results.locator('[data-uncertainty="T"]')).toHaveText("± 0.1");
  await page.getByRole("button", { name: /Plot/ }).first().click();
  await drawForMe(page);
  await expect(page.locator('[data-graph="error-bars"]')).toHaveCount(1);
  await page.getByLabel("Draw the steepest and least steep lines through the error bars").check();
  await expect(page.locator('[data-graph="worst-lines"] line')).toHaveCount(2);
  await drawForMe(page);
  await finish(page, "Finish plotting", "Step 6 of 8 · Analyse");

  await expect(page.getByText(/^Least squares: the slope ± /)).toBeVisible();
  await page.getByLabel("W, your value").fill("4.6");
  await page.getByLabel("The uncertainty in W").fill("90");
  await expect(page.getByRole("status").filter({ hasText: "more than twice" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await serious(page)).toEqual([]);

  await page.goto(`${MIXTURES}/report`);
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("button", { name: "University", exact: true })
    .click();
  const paper = page.getByRole("region", { name: "Report preview" });
  await expect(
    paper.getByText(/^By least squares, the line meets the V axis at −[\d.]+ ± [\d.]+ cm³\.$/),
  ).toBeVisible();
  await expect(paper.getByText(/^W = −\(intercept\) − V₀ = [\d.]+ ± [\d.]+ cm³: /)).toBeVisible();
});
