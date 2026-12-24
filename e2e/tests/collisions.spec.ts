import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Collisions on an air track, on the shared simulation screen (ADRs 0049, 0061, 0065 and 0068).
const ID = "collisions";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const time = async (page: Page) =>
  Number((await page.locator("[data-clock]").textContent())!.replace(/[^\d.]/g, ""));
/** Where a glider is drawn, m along the track. */
const place = async (page: Page, side: "left" | "right") =>
  Number(await page.locator(`[data-draw="${side}"]`).getAttribute("data-at"));
const handle = (page: Page, i: 0 | 1) => page.locator(`[data-handle="${i}"]`);

test("let go, the left glider sets the right one off, and it says how it went", async ({
  page,
}) => {
  await openSim(page, ID, "?m1=400&m2=200&v1=0.80");
  expect(await place(page, "left")).toBeCloseTo(0.35, 3);
  await button(page, "Let them go").click();
  await expect.poll(() => place(page, "right")).toBeGreaterThan(1.2);
  await expect(said(page)).toContainText("They bounced.", { timeout: 10_000 });
  expect(await place(page, "right")).toBeCloseTo(1.92, 2);
  await expect(page.locator(".co-mark")).toHaveCount(2);
  await tool(page, "Marks").click();
  await expect(page.locator(".co-mark")).toHaveCount(0);
  await button(page, "Put them back").click();
  expect(await place(page, "right")).toBeCloseTo(1.15, 3);
});

test("stuck together they go on as one, by the same clock as their graph", async ({ page }) => {
  // With motion reduced a step at a time is all that moves them.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID, "?m1=400&m2=200&v1=0.80&ends=velcro");
  for (let i = 0; i < 24; i++) await button(page, "Step").click();
  expect(await time(page)).toBeCloseTo(1.2, 5);
  const [left, right] = [await place(page, "left"), await place(page, "right")];
  expect(right - left).toBeCloseTo(0.16, 2);
  expect(right).toBeGreaterThan(1.2);
  await expect(page.locator('[data-track="momentum"] .line')).toHaveCount(3);
});

test("the four things to find: swap, bounce back, stick, and stop dead", async ({ page }) => {
  await openSim(page, ID);
  await type(page, "left", "200");
  await expect(found(page, "swap")).toContainText("With equal masses and springs they swap");
  await type(page, "right", "600");
  await expect(found(page, "back")).toContainText("it bounces back");
  await button(page, "Velcro").click();
  await expect(found(page, "stick")).toContainText("of the moving energy is left");
  await type(page, "leftSpeed", "0.6");
  await type(page, "rightSpeed", "-0.2");
  await expect(found(page, "stop")).toContainText("equal and opposite");
  await button(page, "Let them go").click();
  await expect(said(page)).toContainText("stopped almost dead", { timeout: 10_000 });
});

test("where the right one keeps ahead, it says that they never met", async ({ page }) => {
  await openSim(page, ID, "?v1=0.40&v2=1.00");
  await expect(readout(page)).toHaveText("They never meet");
  await button(page, "Let them go").click();
  await expect(said(page)).toContainText("They never met", { timeout: 10_000 });
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?m1=400&m2=200&v1=0.60&v2=0.00&ends=velcro");
  await more(page, "readings");
  await expect(reading(page, "p0")).toHaveText("0.237 kg m/s");
  await expect(reading(page, "p1")).toHaveText("0.237 kg m/s");
  await expect(reading(page, "kept")).toHaveText("67%");
  await openSim(page, ID, "?m1=9e9&m2=cat&v1=-4&v2=-7&ends=glue");
  await expect(box(page, "left")).toHaveValue("600");
  await expect(box(page, "right")).toHaveValue("200");
  await expect(box(page, "leftSpeed")).toHaveValue("0.20");
  await expect(box(page, "rightSpeed")).toHaveValue("-1.00");
  await expect(button(page, "Springs")).toHaveAttribute("aria-pressed", "true");
});

test("each glider's speed is set by pulling it, or by keys, and Enter lets them go", async ({
  page,
}) => {
  await openSim(page, ID);
  await handle(page, 0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "leftSpeed")).toHaveValue("0.45");
  await handle(page, 1).focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(handle(page, 1)).toHaveAttribute("aria-valuetext", "0.20 m/s to the left");
  const at = (await handle(page, 1).boundingBox())!;
  const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 40, y, { steps: 5 });
  await page.mouse.up();
  expect(Number(await box(page, "rightSpeed").inputValue())).toBeLessThan(-0.25);
  await handle(page, 1).focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Put them back")).toBeVisible();
});

test("with no momentum to begin with, the walk gives no percentage of nothing", async ({
  page,
}) => {
  await openSim(page, ID, "?m1=400&m2=200&v1=0.40&v2=-0.80");
  await more(page, "walk");
  await expect(page.locator("[data-gap]")).toContainText("steps that can be told apart");
  await expect(page.locator("[data-gap]")).not.toContainText("%");
});

test("every part open and running, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  await button(page, "Let them go").click();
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

test("on a phone nothing runs past the side, and the graph is in view as they move", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await button(page, "Let them go").click();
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
  await button(page, "Let them go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.1);
  await context.setOffline(false);
});
