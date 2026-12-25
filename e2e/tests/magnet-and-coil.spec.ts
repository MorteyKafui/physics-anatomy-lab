import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// A magnet through a coil, and a coil turned between magnets, on the shared screen (ADR 0061).
const ID = "magnet-and-coil";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const top = (page: Page) => page.locator('.mc-svg [data-digits="top"]');
/** How far the needle is from zero, in degrees. */
const needle = async (page: Page) => {
  const turn = await page.locator("[data-needle]").getAttribute("transform");
  return Number(/rotate\((-?[\d.]+)/.exec(turn ?? "")![1]);
};
const choose = (page: Page, control: string, name: string) =>
  page.locator(`[data-control="${control}"]`).getByText(name, { exact: true }).click();

test("the magnet goes through by itself, and the meter keeps the highest it showed", async ({
  page,
}) => {
  await openSim(page, ID, "?look=push&v=1&n=300&first=north");
  await expect(top(page)).toHaveText("highest 0.0 mA");
  await button(page, "Send the magnet through").click();
  await expect(said(page)).toContainText("back at zero", { timeout: 15_000 });
  await expect(top(page)).toHaveText("highest 32.3 mA");
  expect(Math.abs(await needle(page))).toBeLessThan(1);
});

test("a hand on the magnet kicks the needle, and holding it still lets it fall back", async ({
  page,
}) => {
  await openSim(page, ID);
  const magnet = (await page.locator('[data-magnet="near"] [data-m="tail"]').boundingBox())!;
  const coil = (await page.locator(".mc-wire").boundingBox())!;
  const [x, y] = [magnet.x + magnet.width / 2, magnet.y + magnet.height / 2];
  const [tx, ty] = [coil.x + coil.width / 2, coil.y + coil.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(tx, ty, { steps: 12 });
  await expect(top(page)).not.toHaveText("highest 0.0 mA");
  await expect.poll(async () => Math.abs(await needle(page))).toBeLessThan(0.2);
  const moved = (await page.locator('[data-magnet="far"] [data-m="tail"]').boundingBox())!;
  expect(moved.x).toBeGreaterThan(magnet.x + 30);
  await page.mouse.up();
  // The winder has it back at the start when it is sent through.
  await button(page, "Send the magnet through").click();
  await expect(said(page)).toContainText("The winder pulls");
});

test("the four things to find with the magnet", async ({ page }) => {
  await openSim(page, ID);
  await type(page, "speed", "1");
  await expect(found(page, "faster")).toContainText("0.307 V became 0.614 V");
  await choose(page, "first", "South");
  await expect(found(page, "other")).toContainText("both kicks are too");
  await page.waitForTimeout(600);
  await type(page, "turns", "600");
  await expect(found(page, "turns")).toContainText("Twice the turns are twice the wire");
  await button(page, "Open the switch").click();
  await expect(said(page)).toContainText("No current can flow");
  await expect(found(page, "free")).toContainText("the coil is no magnet");
  await more(page, "readings");
  await expect(reading(page, "current")).toHaveText("0.0 mA");
  await expect(reading(page, "push")).toHaveText("0.0 mN");
});

test("the generator: twice as fast, the same another way, and one way only", async ({ page }) => {
  await openSim(page, ID);
  await choose(page, "look", "The coil (generator)");
  await expect(readout(page)).toHaveText("1.0 turns/s, 80 mT: 0.251 V");
  await type(page, "rate", "2");
  await expect(found(page, "quicker")).toContainText("0.251 V to 0.503 V");
  await page.waitForTimeout(600);
  await type(page, "field", "40");
  await expect(found(page, "same")).toContainText("Still about 0.251 V");
  await choose(page, "rings", "One split ring");
  await expect(found(page, "oneway")).toContainText("commutator");
  await expect(page.locator('[data-round="ring"]')).toHaveCount(1);
  const loop = page.locator('[data-t="loop"]');
  const before = await loop.getAttribute("d");
  await button(page, "Turn the handle").click();
  await expect(loop).not.toHaveAttribute("d", before!);
  await expect(top(page)).toHaveText("highest 0.251 V");
  // On one side of zero, whatever the moment.
  for (let i = 0; i < 5; i += 1) {
    expect(await needle(page)).toBeGreaterThanOrEqual(0);
    await page.waitForTimeout(90);
  }
});

test("a sealed coil's turns are found from the meter, and nothing else says them", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="turns"]').click();
  await expect(box(page, "loops")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(top(page)).toHaveText("highest 0.000 V");
  await button(page, "Turn the handle").click();
  await expect(top(page)).toHaveText("highest 0.583 V");
  const puzzle = page.locator('[data-puzzle="turns"]');
  await puzzle.getByRole("textbox").fill(String(Math.round(0.583 / (0.08 * 0.002 * 4 * Math.PI))));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 290");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  for (const [query, parts] of [
    ["", 6],
    ["?look=turn", 5],
  ] as const) {
    await openSim(page, ID, query);
    await more(page, "see");
    await page.getByText("Letters on the parts").click();
    await expect(page.locator(".mc-svg [data-tag]")).toHaveCount(parts);
  }
});

test("the field is drawn and put away, and nonsense in a link is kept in range", async ({
  page,
}) => {
  await openSim(page, ID, "?look=push&v=99&n=-5&first=up&switch=open");
  await expect(box(page, "speed")).toHaveValue("1.50");
  await expect(box(page, "turns")).toHaveValue("100");
  await expect(button(page, "Close the switch")).toBeVisible();
  const lines = page.locator(".mc-lines");
  await expect(lines).toHaveAttribute("d", /^M/);
  await tool(page, "Field lines").click();
  await expect(lines).toHaveAttribute("d", "");
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  test.setTimeout(60_000);
  for (const query of ["", "?look=turn"]) {
    await openSim(page, ID, query);
    for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
    ).toEqual([]);
  }
});

test("on a phone the bench and the cut are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".mc-svg")).toBeInViewport();
  await expect(page.locator(".mc-in svg")).toBeInViewport();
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
  await type(page, "speed", "1");
  await expect(found(page, "faster")).toBeVisible();
  await context.setOffline(false);
});
