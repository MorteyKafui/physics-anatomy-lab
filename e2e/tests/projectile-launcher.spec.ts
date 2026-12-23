import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, type } from "./sims";

// The projectile launcher: a run that ends by itself, when the ball lands (ADR 0068).
const ID = "projectile-launcher";
const time = async (page: Page) =>
  Number((await page.locator("[data-clock]").textContent())!.replace(" s", ""));
const press = (page: Page, name: "Launch" | "Load it again") =>
  page.getByRole("button", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const choose = (page: Page, control: string, name: string) =>
  page.locator(`[data-control="${control}"]`).getByRole("button", { name, exact: true }).click();
const ball = (page: Page) => page.locator(".pl-ball");

test("launched, the ball flies, lands, stops there and says where", async ({ page }) => {
  await openSim(page, ID, "?a=42");
  await expect(ball(page)).toHaveCount(0);
  await press(page, "Launch").click();
  await expect(ball(page)).toHaveCount(1);
  await expect(said(page)).toHaveText(/^It landed 1\.77 m away after 0\.60 s\.$/, {
    timeout: 10_000,
  });
  await expect(page.locator(".pl-mark").first()).toBeAttached();
  const t = await time(page);
  expect(t).toBe(0.6);
  await page.waitForTimeout(300);
  expect(await time(page)).toBe(t);
  // Play launches it again; loading it takes the ball back.
  await button(page, "Play").click();
  await expect.poll(() => time(page)).toBeLessThan(0.55);
  await press(page, "Load it again").click();
  await expect(ball(page)).toHaveCount(0);
});

test("the graph stops drawing where the ball lands", async ({ page }) => {
  await openSim(page, ID, "?a=42");
  await button(page, "Real time").click();
  await button(page, "Record this").click();
  await press(page, "Launch").click();
  await expect(said(page)).toContainText("It landed");
  const wide = (sel: string) =>
    page.locator(sel).evaluate((el) => (el as unknown as SVGGraphicsElement).getBBox().width);
  const [line, plot] = [
    await wide('[data-track="height"] .line'),
    await wide("[data-track] .grid"),
  ];
  // 0.60 s of 1.2 s.
  expect(line / plot).toBeCloseTo(0.5, 1);
  expect(Math.abs((await wide(".was")) - line)).toBeLessThan(2);
  await button(page, "Speeds").click();
  await expect(page.locator('[data-track="speeds"] .line')).toHaveCount(2);
});

test("the four things to find: furthest, a pair, level, the air", async ({ page }) => {
  await openSim(page, ID);
  await type(page, "angle", "43");
  await expect(found(page, "far")).toContainText("At 43° it lands");
  await type(page, "angle", "30");
  await page.waitForTimeout(500);
  await type(page, "angle", "54");
  await expect(found(page, "pair")).toContainText("30° and 54° both reach");
  await type(page, "angle", "0");
  await page.waitForTimeout(500);
  await type(page, "speed", "5");
  await expect(found(page, "level")).toContainText("Neither: 0.17 s and 0.17 s");
  await type(page, "angle", "42");
  await choose(page, "ball", "Table tennis");
  await expect(found(page, "light")).toContainText("cm short of the no-air path");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?a=0&v=3.0&h=45&ball=light&air=0");
  await more(page, "readings");
  // √(2 × 0.45 ÷ 9.80665) = 0.303 s, at 3 m/s.
  await expect(reading(page, "time")).toHaveText("0.303 s");
  await expect(reading(page, "range")).toHaveText("0.909 m");
  await expect(reading(page, "short")).toHaveText("0.0 cm");
  await openSim(page, ID, "?a=500&v=cat&h=-1&ball=egg");
  await expect(box(page, "angle")).toHaveValue("80");
  await expect(box(page, "speed")).toHaveValue("4.0");
  await expect(box(page, "height")).toHaveValue("15");
  await expect(readout(page)).toHaveText(/^θ = 80°/);
});

test("it is aimed by dragging and by keys, and Enter launches", async ({ page }) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^Projectile launcher\./ });
  await bench.focus();
  await page.keyboard.press("ArrowUp");
  await expect(box(page, "angle")).toHaveValue("21");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(bench).toHaveAttribute("aria-valuetext", "Aimed 31 degrees above level");
  await page.keyboard.press("Enter");
  await expect(ball(page)).toHaveCount(1);
  // Aiming again loads it.
  const at = (await bench.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height * 0.7);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height * 0.5, { steps: 5 });
  await page.mouse.up();
  await expect(ball(page)).toHaveCount(0);
  expect(Number(await box(page, "angle").inputValue())).toBeGreaterThan(40);
});

test("the path with no air is shown beside the ball's own", async ({ page }) => {
  await openSim(page, ID, "?a=42&ball=light");
  await more(page, "see");
  await page.getByLabel("The path with no air").check();
  await expect(page.locator(".pl-no-air")).toHaveCount(1);
  await page.getByLabel("Its speed along and up").uncheck();
  await press(page, "Launch").click();
  await expect(ball(page)).toHaveCount(1);
  await expect(page.locator(".pl-arrow")).toHaveCount(0);
});

test("with reduced motion it is launched and landed at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID, "?a=42");
  await press(page, "Launch").click();
  await expect(said(page)).toContainText("It landed 1.77 m away");
  expect(await time(page)).toBe(0.6);
});

test("every part open and landed, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  await button(page, "Real time").click();
  await press(page, "Launch").click();
  await expect(said(page)).toContainText("It landed");
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone nothing runs past the side of the screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await press(page, "Launch").click();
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
  await button(page, "Real time").click();
  await press(page, "Launch").click();
  await expect(said(page)).toContainText("It landed");
  await context.setOffline(false);
});
