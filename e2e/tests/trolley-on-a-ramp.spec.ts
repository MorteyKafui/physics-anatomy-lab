import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// A trolley on a ramp, on the shared simulation screen (ADRs 0049, 0061, 0065 and 0068).
const ID = "trolley-on-a-ramp";
const time = async (page: Page) =>
  Number((await page.locator("[data-clock]").textContent())!.replace(/[^\d.]/g, ""));
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** Where the trolley is drawn, m from the sensor. */
const place = async (page: Page) =>
  Number(await page.locator('[data-draw="trolley"]').getAttribute("data-at"));
const dots = async (page: Page) =>
  ((await page.locator('[data-draw="marks"]').innerHTML()).match(/M/g) ?? []).length;

test("let go, it rolls, leaves its dots, stops at the bottom and says how it went", async ({
  page,
}) => {
  await openSim(page, ID);
  expect(await place(page)).toBeCloseTo(0.3, 3);
  expect(await dots(page)).toBe(0);
  await button(page, "Let it go").click();
  await expect.poll(() => place(page)).toBeGreaterThan(0.5);
  await expect(said(page)).toContainText("It reached the bottom after 1.53 s", { timeout: 10_000 });
  expect(await place(page)).toBeCloseTo(1.8, 2);
  // One as it is let go, and one for each tenth of a second.
  expect(await dots(page)).toBe(16);
  await tool(page, "Dots").click();
  expect(await dots(page)).toBe(0);
  await button(page, "Put it back").click();
  expect(await place(page)).toBeCloseTo(0.3, 3);
});

test("pushed up it slows, turns and comes back, by the same clock as its graph", async ({
  page,
}) => {
  // With motion reduced a step at a time is all that moves it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID, "?deg=8&from=160&push=1.0");
  for (let i = 0; i < 10; i++) await button(page, "Step").click();
  expect(await time(page)).toBeCloseTo(0.5, 5);
  const up = await place(page);
  expect(up).toBeLessThan(1.3);
  for (let i = 0; i < 20; i++) await button(page, "Step").click();
  expect(await time(page)).toBeCloseTo(1.5, 5);
  expect(await place(page)).toBeGreaterThan(up + 0.2);
  await button(page, "Velocity").click();
  await expect(page.locator('[data-track="velocity"] .line')).toHaveCount(1);
});

test("the four things to find: steeper, heavier, there and back, held by friction", async ({
  page,
}) => {
  await openSim(page, ID);
  await type(page, "slope", "17");
  await expect(found(page, "steeper")).toContainText("From 8° to 17°");
  await page.waitForTimeout(500);
  await type(page, "load", "500");
  await expect(found(page, "heavier")).toContainText("It hardly changes");
  await type(page, "start", "160");
  await type(page, "push", "1.5");
  await expect(found(page, "return")).toContainText("one straight line, right through zero");
  await type(page, "push", "0");
  await type(page, "slope", "8");
  await button(page, "Wheels and felt").click();
  await expect(found(page, "stays")).toContainText("At 8° friction still matches");
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("Friction holds it", { timeout: 10_000 });
  expect(await place(page)).toBeCloseTo(1.6, 3);
});

test("too hard a push reaches the top stop, and it says what to change", async ({ page }) => {
  await openSim(page, ID, "?deg=2&from=60&push=2.0");
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("Push it less, or start it lower down", {
    timeout: 10_000,
  });
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?deg=10&from=50&load=250");
  await more(page, "readings");
  await expect(reading(page, "formula")).toHaveText("1.70 m/s²");
  await expect(reading(page, "a")).toHaveText("1.62 m/s²");
  await expect(reading(page, "slowing")).toHaveText("it is not pushed up");
  await expect(readout(page)).toHaveText("θ = 10°, a = 1.62 m/s²");
  await openSim(page, ID, "?deg=99&from=cat&push=-3&load=1e9");
  await expect(box(page, "slope")).toHaveValue("20.0");
  await expect(box(page, "start")).toHaveValue("30");
  await expect(box(page, "push")).toHaveValue("0.0");
  await expect(box(page, "load")).toHaveValue("1000");
});

test("the trolley is dragged along the ramp and moved by keys, and Enter lets it go", async ({
  page,
}) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^Trolley on a ramp\./ });
  await bench.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "start")).toHaveValue("31");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(bench).toHaveAttribute("aria-valuetext", "Starts 41 centimetres from the sensor");
  const at = (await bench.boundingBox())!;
  await page.mouse.move(at.x + at.width * 0.3, at.y + at.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width * 0.6, at.y + at.height * 0.62, { steps: 5 });
  await page.mouse.up();
  expect(Number(await box(page, "start").inputValue())).toBeGreaterThan(90);
  await bench.focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Put it back")).toBeVisible();
});

test("every part open and running, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  await button(page, "Let it go").click();
  await page.waitForTimeout(400);
  await button(page, "Pause").click();
  // From the top: scrolled, a button passing under the pinned stage would count as covered.
  await page.evaluate(() => window.scrollTo(0, 0));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone nothing runs past the side, and the graph is in view as it rolls", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await button(page, "Let it go").click();
  await expect(page.locator("[data-track]")).toBeInViewport({ ratio: 0.9 });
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
  await button(page, "Let it go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.1);
  await context.setOffline(false);
});
