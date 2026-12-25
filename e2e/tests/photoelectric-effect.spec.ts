import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Light on a metal in a vacuum tube, on the shared screen (ADR 0061).
const ID = "photoelectric-effect";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const digits = (page: Page, name: string) => page.locator(`.pe-svg [data-digits="${name}"]`);
const amps = async (page: Page) => parseFloat((await digits(page, "current").textContent())!);

test("the four things to find: the colour, the brightness, the volts, and both", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(digits(page, "current")).toHaveText("0.0 nA");
  await expect(page.locator("[data-electron]")).toHaveCount(0);
  await type(page, "wavelength", "400");
  await expect(found(page, "free")).toContainText("It begins at 525 nm");
  await expect(digits(page, "current")).toHaveText("183.7 nA");
  expect(await page.locator("[data-electron]").count()).toBeGreaterThan(3);

  await type(page, "wavelength", "650");
  await type(page, "power", "10");
  await expect(found(page, "bright")).toContainText("comes in packets");
  await expect(digits(page, "current")).toHaveText("0.0 nA");

  await type(page, "wavelength", "400");
  await type(page, "power", "4");
  await type(page, "volts", "-0.75");
  await expect(found(page, "stop")).toContainText("even the fastest are turned back");
  await page.waitForTimeout(600);
  await type(page, "power", "8");
  await expect(found(page, "same")).toContainText("not one of them is faster");
  await expect(digits(page, "current")).toHaveText("0.0 nA");
});

test("photons arrive and electrons cross; paused they stop, and the tool puts them away", async ({
  page,
}) => {
  await openSim(page, ID, "?w=300&p=8&v=1&plate=sodium");
  const place = () =>
    page
      .locator("[data-electron]")
      .evaluateAll((all) => all.map((c) => c.getAttribute("cx")).join());
  const first = await place();
  expect(first).not.toContain("NaN");
  await expect.poll(place).not.toBe(first);
  const photons = await page
    .locator("[data-photon]:visible")
    .evaluateAll((all) => all.map((g) => g.getAttribute("transform")).join());
  expect(photons).toContain("translate(");
  expect(photons).not.toContain("NaN");
  await button(page, "Pause").click();
  await page.waitForTimeout(150);
  const stopped = await place();
  await page.waitForTimeout(300);
  expect(await place()).toBe(stopped);
  await tool(page, "Photons and electrons").click();
  await expect(page.locator("[data-electron]")).toHaveCount(0);
});

test("the dial on the supply is turned by dragging it, and the lamp is switched off and on", async ({
  page,
}) => {
  await openSim(page, ID, "?w=300&p=5&v=0&plate=sodium");
  const dial = (await page.locator(".pe-dial").first().boundingBox())!;
  const [x, y] = [dial.x + dial.width / 2, dial.y + dial.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 40, y, { steps: 4 });
  await expect.poll(async () => Number(await box(page, "volts").inputValue())).toBeLessThan(-0.3);
  await page.mouse.move(x - 900, y, { steps: 4 });
  await page.mouse.up();
  await expect(box(page, "volts")).toHaveValue("-5.00");
  await expect(digits(page, "current")).toHaveText("0.0 nA");
  await button(page, "Switch the lamp off").click();
  await expect(said(page)).toContainText("The lamp is off");
  await expect(page.locator(".pe-beam")).toHaveCount(0);
  await button(page, "Switch the lamp on").click();
  await expect(page.locator(".pe-beam")).toHaveCount(1);
});

test("the readings are the model's, and nonsense in a link is kept in range", async ({ page }) => {
  await openSim(page, ID, "?w=200&p=5&v=0&plate=sodium&to=copper");
  await more(page, "readings");
  await expect(reading(page, "photon")).toHaveText("6.20 eV");
  await expect(reading(page, "left")).toHaveText("3.84 eV");
  await expect(reading(page, "stops")).toHaveText("1.55 V");
  await expect(reading(page, "formula")).toHaveText("3.84 V");
  await expect(readout(page)).toContainText("200 nm, 5.0 mW, 0.00 V:");
  for (const name of ["Brightness", "Stopping", "Volts"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now")).toBeVisible();
  }
  await openSim(page, ID, "?w=1e9&p=-4&v=x&plate=soup&to=cheese");
  await expect(box(page, "wavelength")).toHaveValue("700");
  await expect(box(page, "power")).toHaveValue("0.0");
  await expect(box(page, "volts")).toHaveValue("0.00");
});

test("a painted metal is found by stopping its electrons, and nothing says it", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="metal"]').click();
  await expect(page.locator('[data-control="plate"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator(".pe-in")).not.toContainText("4.50");
  await expect(page.locator(".pe-in")).not.toContainText("1.70");
  expect(await amps(page)).toBeGreaterThan(10);
  await type(page, "volts", "-1.65");
  await expect.poll(() => amps(page)).toBeGreaterThan(0);
  await type(page, "volts", "-1.7");
  await expect(digits(page, "current")).toHaveText("0.0 nA");
  const puzzle = page.locator('[data-puzzle="metal"]');
  await puzzle.getByRole("textbox").fill((6.2 - 1.7).toFixed(2));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 4.50");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "see");
  await page.getByText("Letters on the parts").click();
  await expect(page.locator(".pe-svg [data-tag]")).toHaveCount(6);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?w=300&p=5&v=1");
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the electrons are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".pe-svg")).toBeInViewport();
  await expect(page.locator(".pe-in svg")).toBeInViewport();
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
  await type(page, "wavelength", "400");
  await expect(found(page, "free")).toBeVisible();
  await context.setOffline(false);
});
