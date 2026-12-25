import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Lamps in series and parallel, on the shared simulation screen (ADRs 0049, 0061 and 0065).
const ID = "lamps";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** How bright each lamp is drawn, from 0 to about 1. */
const brightness = (page: Page) =>
  page
    .locator("[data-bright]")
    .evaluateAll((els) => els.map((e) => Number((e as SVGElement).dataset.bright)));
const unscrew = (page: Page) => button(page, "Unscrew or refit lamp 1");

test("the seven things to find: dimmer, all out, as bright, still lit, not half, mixed, worn", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  const [one] = await brightness(page);
  expect(one).toBeGreaterThan(0.95);
  await type(page, "lamps", "2");
  await expect(found(page, "row")).toContainText("each has only 3.0 V");
  for (const b of await brightness(page)) expect(b).toBeLessThan(0.5);

  await unscrew(page).click();
  await expect(found(page, "loop")).toContainText("They all go out");
  await expect(said(page)).toHaveText("Lamp 1 is out, and no lamp is lit.");
  expect(await brightness(page)).toEqual([0, 0]);
  await unscrew(page).click();

  await button(page, "In parallel").click();
  await expect(found(page, "side")).toContainText("it now gives 119 mA");
  for (const b of await brightness(page)) expect(b).toBeGreaterThan(0.95);

  await unscrew(page).click();
  await expect(found(page, "branch")).toContainText("They stay lit");
  const [out, lit] = await brightness(page);
  expect([out, lit! > 0.95]).toEqual([0, true]);
  await unscrew(page).click();

  await type(page, "cells", "2");
  await expect(found(page, "half")).toContainText("does not follow Ohm's law");

  await type(page, "cells", "4");
  await button(page, "One, then two side by side").click();
  await expect(box(page, "lamps")).toHaveValue("3");
  await expect(found(page, "mixed")).toContainText("Lamp 1 carries all of the current");
  const [first, second, third] = await brightness(page);
  expect(first).toBeGreaterThan(second!);
  expect(second).toBe(third);

  await button(page, "In parallel").click();
  await type(page, "inside", "4");
  await expect(found(page, "worn")).toContainText("A worn battery keeps more of its own push");
});

test("each way of joining has its formula, its numbers and each lamp's share", async ({ page }) => {
  await openSim(page, ID, "?lamps=3");
  const happens = page.locator("[data-happens]");
  const lamp = (n: number) => happens.locator(`[data-row="lamp${n}"]`);
  await expect(happens).toContainText("R = R1 + R2 + R3");
  await button(page, "In parallel").click();
  await expect(happens).toContainText("R = 1 ÷ (1/R1 + 1/R2 + 1/R3)");
  await button(page, "Two in a row, beside one").click();
  await expect(happens).toContainText("R = (R1 + R2) × R3 ÷ (R1 + R2 + R3)");
  await expect(lamp(3)).toContainText("5.90 V");
  await expect(lamp(1)).toContainText("2.95 V");
  // The first unscrewed breaks its row, and only the third is left.
  await unscrew(page).click();
  await expect(said(page)).toHaveText("Lamp 1 is out. Still lit: 3.");
  await expect(happens).toContainText("One lamp has the battery to itself");
  // Taking one lamp away leaves an ordinary loop of two.
  await unscrew(page).click();
  await type(page, "lamps", "2");
  await expect(button(page, "In series")).toHaveAttribute("aria-pressed", "true");
});

test("the switch is worked by its button, a press on it, and Enter, and shows the e.m.f.", async ({
  page,
}) => {
  await openSim(page, ID, "?lamps=2&join=series&r=5&vm=battery");
  await tool(page, "Voltmeter").click();
  const volts = page.locator('[data-digits="voltmeter"]');
  const lever = page.locator('[data-slot="lever"]');
  await expect(volts).not.toHaveText("6.00 V");
  await button(page, "Open or close the switch").click();
  await expect(lever).toHaveAttribute("data-open", "");
  await expect(volts).toHaveText("6.00 V");
  await expect(page.locator('[data-digits="ammeter"]')).toHaveText("0 mA");
  expect(await brightness(page)).toEqual([0, 0]);
  await expect(page.locator("[data-happens]")).toContainText("The path is broken");
  const at = (await lever.boundingBox())!;
  await page.mouse.click(at.x + at.width / 2, at.y + at.height * 0.8);
  await expect(lever).not.toHaveAttribute("data-open", "");
  await expect(said(page)).toHaveText("The switch is closed.");
  await page.getByRole("slider", { name: /^Lamps in series and parallel\./ }).press("Enter");
  await expect(lever).toHaveAttribute("data-open", "");
});

test("a worn battery's own resistance is found with the switch and both meters", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="worn"]').click();
  const puzzle = page.locator('[data-puzzle="worn"]');
  await expect(page.locator('[data-control="inside"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await tool(page, "Voltmeter").click();
  const digits = (which: string) => page.locator(`[data-digits="${which}"]`);
  const read = async (which: string) => parseFloat((await digits(which).textContent())!);
  // The meters follow the switch a moment later, so each is read once it has.
  await expect(digits("voltmeter")).toHaveText(/\d V$/);
  await button(page, "Open or close the switch").click();
  await expect(digits("ammeter")).toHaveText("0 mA");
  const emf = await read("voltmeter");
  await button(page, "Open or close the switch").click();
  await expect(digits("ammeter")).not.toHaveText("0 mA");
  const inside = (emf - (await read("voltmeter"))) / ((await read("ammeter")) / 1000);
  await puzzle.getByRole("textbox").fill(inside.toFixed(1));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 20.0 Ω.");
});

test("which lamp is brightest is guessed in the dark, then the switch closes", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="brightest"]').click();
  await expect.poll(() => brightness(page)).toEqual([0, 0, 0]);
  await button(page, "Lamps 2 and 3").click();
  await expect(page.locator("[data-puzzle-said]")).toContainText("it is only shared");
  const [first, second] = await brightness(page);
  expect(first).toBeGreaterThan(second!);
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?cells=4&lamps=3&join=parallel&out=2");
  await more(page, "readings");
  await expect(reading(page, "main")).toHaveText("119 mA");
  await expect(reading(page, "amps")).toHaveText("59 mA");
  await expect(reading(page, "kind")).toContainText("the currents add up");
  await expect(page.locator('[data-digits="ammeter"]')).toHaveText("119 mA");
  await expect(readout(page)).toHaveText("lamp 1: 5.88 V, battery: 119 mA");
  // Nonsense is kept in range.
  await openSim(page, ID, "?cells=99&lamps=-3&join=cat&out=7x");
  await expect(box(page, "cells")).toHaveValue("4");
  await expect(box(page, "lamps")).toHaveValue("1");
  expect((await brightness(page))[0]).toBeGreaterThan(0.95);
});

test("a lamp is unscrewed by pressing it, and the keys change the cells", async ({ page }) => {
  await openSim(page, ID, "?lamps=3&join=parallel");
  const glass = (await page.locator('[data-slot="bulb-1"]').last().boundingBox())!;
  const press = () => page.mouse.click(glass.x + glass.width / 2, glass.y + glass.height / 2);
  await press();
  await expect(said(page)).toHaveText("Lamp 2 is out. The others stay lit.");
  await press();
  await expect(said(page)).toHaveText("Lamp 2 is back in its holder.");

  const bench = page.getByRole("slider", { name: /^Lamps in series and parallel\./ });
  await bench.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(box(page, "cells")).toHaveValue("3");
  await page.keyboard.press("Home");
  await expect(bench).toHaveAttribute("aria-valuetext", "1 cell in the battery");
  await page.keyboard.press("Space");
  await expect(said(page)).toHaveText("Lamp 1 is out. The others stay lit.");
});

test("the voltmeter is clipped on when asked for, and reads the whole battery across a gap", async ({
  page,
}) => {
  await openSim(page, ID, "?lamps=2&join=series&out=1");
  const meter = page.locator('[data-digits="voltmeter"]');
  await expect(meter).toBeHidden();
  await tool(page, "Voltmeter").click();
  await expect(meter).toBeVisible();
  await expect(meter).toHaveText("6.00 V");
  await expect(page.locator('[data-digits="ammeter"]')).toHaveText("0 mA");
});

test("the charge moves until it is paused, and stands still in a broken loop", async ({ page }) => {
  await openSim(page, ID, "?lamps=2&join=parallel");
  const dots = page.locator(".lp-charge");
  await expect(dots).toHaveCount(2);
  const style = (what: "animationPlayState" | "animationName") =>
    dots.first().evaluate((el, w) => getComputedStyle(el)[w], what);
  expect(await style("animationPlayState")).toBe("running");
  await button(page, "Pause").click();
  expect(await style("animationPlayState")).toBe("paused");
  await button(page, "In series").click();
  await expect(dots).toHaveCount(1);
  await unscrew(page).click();
  expect(await style("animationName")).toBe("none");
  await tool(page, "Moving charge").click();
  await expect(dots).toHaveCount(0);
});

test("with motion reduced the charge is drawn still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  expect(
    await page
      .locator(".lp-charge")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?lamps=2");
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the voltages are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID, "?lamps=3");
  await expect(page.locator(".lp-svg")).toBeInViewport();
  await expect(page.getByText("Voltage as height")).toBeInViewport();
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
  await type(page, "lamps", "3");
  await expect(found(page, "row")).toBeVisible();
  await context.setOffline(false);
});
