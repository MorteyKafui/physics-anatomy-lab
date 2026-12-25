import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Ice on a heater until it has melted, boiled and gone, on the shared screen (ADR 0061).
const ID = "ice-to-steam";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const digits = (page: Page, name: string) => page.locator(`.is-svg [data-digits="${name}"]`);
const kinds = (page: Page, kind: string) =>
  page.locator(`.is-molecule[data-kind="${kind}"]`).count();

test("the ice melts, the water boils and all of it goes", async ({ page }) => {
  test.setTimeout(60_000);
  await openSim(page, ID, "?p=500&m=100&t=-10&beaker=bare");
  await expect(digits(page, "temperature")).toHaveText("−10.0 °C");
  expect(await kinds(page, "ice")).toBe(48);
  // In rows, each in a place of its own.
  const places = await page
    .locator("[data-molecule]")
    .evaluateAll((all) =>
      all.map((g) => /translate\(([^)]+)\)/.exec(g.getAttribute("transform")!)![1]),
    );
  expect(new Set(places).size).toBe(48);
  expect(places.join()).not.toContain("NaN");
  await button(page, "5 min/s").click();
  await button(page, "Switch the heater on").click();
  await expect(digits(page, "temperature")).toHaveText("100.0 °C", { timeout: 15_000 });
  await expect(page.locator("[data-bubble]").first()).toBeVisible();
  await expect(said(page)).toContainText("All of the water has boiled away", { timeout: 20_000 });
  expect(await kinds(page, "steam")).toBe(48);
  await button(page, "Start again with ice").click();
  await expect(digits(page, "temperature")).toHaveText("−10.0 °C");
  await expect(digits(page, "energy")).toHaveText("0.0 kJ");
  expect(await kinds(page, "ice")).toBe(48);
});

test("the three things to find: a weak heater, a wrapped beaker, and twice the ice", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await type(page, "power", "40");
  await expect(found(page, "weak")).toContainText("With 40 W it stops at 92.7 °C");
  await page.locator('[data-control="beaker"]').getByText("Wrapped, lid on").click();
  await expect(found(page, "wrap")).toContainText("it loses only 9 W");
  await expect(page.locator(".is-lagging")).toHaveCount(2);
  await type(page, "power", "400");
  await type(page, "mass", "100");
  await page.waitForTimeout(600);
  await type(page, "mass", "200");
  await expect(found(page, "twice")).toContainText("About twice as long");
});

test("the dial on the supply is turned by dragging it, as far as it goes", async ({ page }) => {
  await openSim(page, ID);
  const dial = (await page.locator(".is-dial").first().boundingBox())!;
  const [x, y] = [dial.x + dial.width / 2, dial.y + dial.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y, { steps: 4 });
  await expect.poll(async () => Number(await box(page, "power").inputValue())).toBeGreaterThan(310);
  await page.mouse.move(x + 900, y, { steps: 4 });
  await page.mouse.up();
  await expect(box(page, "power")).toHaveValue("500");
  await expect(digits(page, "power")).toHaveText("500 W");
});

test("the readings are the model's, the molecules are put away, and nonsense is kept in range", async ({
  page,
}) => {
  await openSim(page, ID, "?p=300&m=200&t=-20&beaker=bare");
  await more(page, "readings");
  await expect(reading(page, "boils")).toHaveText("9.0 min");
  await expect(reading(page, "book")).toHaveText("8.8 min");
  await expect(reading(page, "all")).toHaveText("610.2 kJ");
  await expect(readout(page)).toHaveText("200 g, −20.0 °C, 300 W: 9.0 min");
  for (const name of ["Hottest", "Heat", "Grams", "Temperature"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now").first()).toBeAttached();
  }
  await tool(page, "Molecules").click();
  await expect(page.locator("[data-molecule]")).toHaveCount(0);
  await openSim(page, ID, "?p=1e9&m=-4&t=55&beaker=soup");
  await expect(box(page, "power")).toHaveValue("500");
  await expect(box(page, "mass")).toHaveValue("50");
  await expect(box(page, "start")).toHaveValue("0");
});

test("ice is weighed with a heater and a clock, and nothing on the screen says it", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  const drawn = await page.locator("[data-cube]").count();
  await more(page, "puzzles");
  await page.locator('[data-start="ice"]').click();
  await expect(box(page, "mass")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator("[data-cube]")).toHaveCount(drawn);
  await expect(page.locator(".is-in-reads")).toHaveText("−10.0 °C");
  await expect(button(page, "Heat")).toHaveCount(0);
  const puzzle = page.locator('[data-puzzle="ice"]');
  await puzzle.getByRole("textbox").fill("275");
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 275 g");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "see");
  await page.getByText("Letters on the parts").click();
  await expect(page.locator(".is-svg [data-tag]")).toHaveCount(5);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the molecules are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".is-svg")).toBeInViewport();
  await expect(page.locator(".is-in svg")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("after one visit it works with no connection", async ({ page, context }) => {
  test.setTimeout(90_000);
  await openSim(page, ID);
  await onDevice(page, ID);
  await context.setOffline(true);
  await page.reload();
  await type(page, "power", "30");
  await expect(found(page, "weak")).toBeVisible();
  await context.setOffline(false);
});
