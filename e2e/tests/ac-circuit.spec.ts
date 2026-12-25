import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// A resistor, a coil and a capacitor on a supply that can be tuned, on the shared screen (ADR 0061).
const ID = "ac-circuit";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const digits = (page: Page, name: string) => page.locator(`.ac-svg [data-digits="${name}"]`);
const choose = (page: Page, name: string) =>
  page.locator('[data-control="parts"]').getByText(name, { exact: true }).click();

test("the four things to find: the peak, more volts than the supply, late and early", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(digits(page, "amps")).toHaveText("46 mA");
  await type(page, "hertz", "225");
  await expect(found(page, "tune")).toContainText("At 225 Hz it is 257 mA");
  await expect(digits(page, "amps")).toHaveText("257 mA");
  await type(page, "ohms", "5");
  await expect(found(page, "five")).toContainText("from a supply of 6 V");
  await choose(page, "Resistor and coil");
  await expect(found(page, "late")).toContainText("always catching up");
  await expect(box(page, "farads")).toHaveCount(0);
  await choose(page, "Resistor and capacitor");
  await page.waitForTimeout(600);
  await type(page, "hertz", "400");
  await expect(found(page, "early")).toContainText("It went up");
  await expect(box(page, "henries")).toHaveCount(0);
});

test("the dial on the supply is turned by dragging it, as far as it goes", async ({ page }) => {
  await openSim(page, ID);
  const dial = (await page.locator(".ac-dial").first().boundingBox())!;
  const [x, y] = [dial.x + dial.width / 2, dial.y + dial.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y, { steps: 4 });
  await expect.poll(async () => Number(await box(page, "hertz").inputValue())).toBeGreaterThan(110);
  await page.mouse.move(x + 900, y, { steps: 4 });
  await page.mouse.up();
  await expect(box(page, "hertz")).toHaveValue("500");
  await expect(digits(page, "hertz")).toHaveText("500 Hz");
});

test("let run, the charge goes to and fro and the arrows turn; the tool puts the charge away", async ({
  page,
}) => {
  await openSim(page, ID);
  const arrows = page.locator("[data-turns]");
  const before = await arrows.getAttribute("transform");
  await button(page, "Let it run").click();
  await expect(said(page)).toContainText("one way, then the other");
  await expect(arrows).not.toHaveAttribute("transform", before!);
  await expect(page.locator(".sim-graph-plot")).toBeVisible();
  await expect(page.locator(".ac-charge")).toHaveCount(1);
  await tool(page, "Moving charge").click();
  await expect(page.locator(".ac-charge")).toHaveCount(0);
});

test("the readings are the model's, and nonsense in a link is kept in range", async ({ page }) => {
  await openSim(page, ID, "?in=all&f=100&r=20&l=50&c=10&v=6");
  await more(page, "readings");
  await expect(reading(page, "impedance")).toHaveText("130 Ω");
  await expect(reading(page, "coil")).toHaveText("31.4 Ω");
  await expect(reading(page, "capacitor")).toHaveText("159 Ω");
  await expect(reading(page, "tuned")).toHaveText("225.1 Hz");
  await expect(reading(page, "step")).toHaveText("80° ahead of the supply");
  await expect(readout(page)).toHaveText("100 Hz, 20 Ω, 50 mH, 10 µF: 46 mA");
  for (const name of ["Impedance", "Lateness", "Current"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now")).toBeVisible();
  }
  await openSim(page, ID, "?in=soup&f=1e9&r=-4&l=&c=x&v=99");
  await expect(box(page, "hertz")).toHaveValue("500");
  await expect(box(page, "ohms")).toHaveValue("5");
  await expect(box(page, "farads")).toHaveValue("10");
  await expect(box(page, "volts")).toHaveValue("12");
});

test("an unmarked capacitor is found by tuning, and nothing on the screen says it", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="unmarked"]').click();
  await expect(box(page, "farads")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator(".ac-in")).not.toContainText("µF");
  const amps = async (hertz: number) => {
    await type(page, "hertz", String(hertz));
    await expect(digits(page, "hertz")).toHaveText(`${hertz} Hz`);
    return parseInt((await digits(page, "amps").textContent())!, 10);
  };
  const [below, at, above] = [await amps(140), await amps(155), await amps(170)];
  expect(at).toBeGreaterThan(Math.max(below, above));
  const puzzle = page.locator('[data-puzzle="unmarked"]');
  await puzzle.getByRole("textbox").fill((1e6 / (4 * Math.PI ** 2 * 155 ** 2 * 0.05)).toFixed(1));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 21");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  for (const [query, parts] of [
    ["", 6],
    ["?in=resistor", 4],
  ] as const) {
    await openSim(page, ID, query);
    await more(page, "see");
    await page.getByText("Letters on the parts").click();
    await expect(page.locator(".ac-svg [data-tag]")).toHaveCount(parts);
  }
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

test("on a phone the bench and the arrows are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".ac-svg")).toBeInViewport();
  await expect(page.locator(".ac-in svg")).toBeInViewport();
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
  await type(page, "hertz", "225");
  await expect(found(page, "tune")).toBeVisible();
  await context.setOffline(false);
});
