import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Glass block and prism, on the shared simulation screen (ADRs 0049, 0061 and 0065).
const ID = "glass-and-prism";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const choose = (page: Page, control: string, name: string) =>
  page.locator(`[data-control="${control}"]`).getByRole("button", { name, exact: true }).click();

test("the five things to find: straight on, sideways, trapped, colours, turned least", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(page.locator("[data-watch]")).toContainText("25.1");
  await type(page, "angle", "0");
  await expect(found(page, "straight")).toContainText("Straight on");
  await type(page, "angle", "60");
  await expect(found(page, "aside")).toContainText("going the same way as before, at 60.0°");

  await button(page, "Change the block").click();
  await expect(said(page)).toContainText("A half round is on the paper");
  await expect(found(page, "trapped")).toContainText("Past 41.3°");
  await expect(page.locator("[data-watch]")).toContainText("0");
  await expect(page.locator('[data-angle="r"]')).toHaveCount(0);

  await choose(page, "shape", "Prism");
  await choose(page, "light", "White");
  await expect(found(page, "colours")).toContainText("Red and violet leave");
  await type(page, "angle", "49.5");
  await expect(found(page, "least")).toContainText("30.1° from the normal at each face");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?i=50&of=prism&light=white&in=flint");
  await more(page, "readings");
  await expect(reading(page, "index")).toHaveText("1.785");
  await expect(reading(page, "critical")).toHaveText("34.1°");
  await expect(reading(page, "shift")).toHaveText("only a block does this");
  await expect(readout(page)).toHaveText("Prism: i = 50.0°, r = 25.4°");
  await openSim(page, ID, "?i=999&of=cat&light=7&in=jelly");
  await expect(box(page, "angle")).toHaveValue("85.0");
  await expect(readout(page)).toContainText("Block:");
});

test("the ray box is turned by hand on either view, and by the keys", async ({ page }) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^Glass block and prism\./ });
  await bench.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "angle")).toHaveValue("40.5");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(box(page, "angle")).toHaveValue("35.5");
  await page.keyboard.press("End");
  await expect(bench).toHaveAttribute("aria-valuetext", "Ray at 85.0 degrees from the normal");
  await page.keyboard.press("Space");
  await expect(said(page)).toContainText("A half round is on the paper");

  // From straight above: up and to the left by as much is 45 degrees.
  const view = (await page.locator(".gp-in").boundingBox())!;
  const middle = { x: view.x + view.width / 2, y: view.y + (36 + view.height - 66) / 2 };
  await page.mouse.move(middle.x - 60, middle.y - 90);
  await page.mouse.down();
  await page.mouse.move(middle.x - 70, middle.y - 70, { steps: 4 });
  await page.mouse.up();
  expect(Math.abs(Number(await box(page, "angle").inputValue()) - 45)).toBeLessThanOrEqual(1);
});

test("white light is one ray until the prism, and every colour after it", async ({ page }) => {
  await openSim(page, ID, "?i=60&of=prism&light=white");
  const colours = page.locator(".gp-in-colour");
  // White, and the colours from violet to red.
  await expect.poll(() => colours.count()).toBeGreaterThan(5);
  await choose(page, "shape", "Block");
  await expect(colours).toHaveCount(1);
  await tool(page, "Angles").click();
  await expect(page.locator("[data-angle]")).toHaveCount(0);
});

test("the waves move until they are paused, and are still with motion reduced", async ({
  page,
}) => {
  await openSim(page, ID);
  const style = (what: "animationPlayState" | "animationName") =>
    page
      .locator(".gp-in-ray")
      .first()
      .evaluate((el, w) => getComputedStyle(el)[w], what);
  expect(await style("animationPlayState")).toBe("running");
  await button(page, "Pause").click();
  expect(await style("animationPlayState")).toBe("paused");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".gp-in-ray").first()).toBeAttached();
  await expect.poll(() => style("animationName")).toBe("none");
});

test("each graph has the ray on it, until no light gets out", async ({ page }) => {
  await openSim(page, ID, "?i=30&of=half");
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  await type(page, "angle", "60");
  await expect(page.locator(".sim-graph .now")).toHaveCount(0);
  await button(page, "Straight line").click();
  await expect(page.locator(".sim-graph .now")).toHaveCount(0);
  await type(page, "angle", "20");
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?of=prism&light=white&i=50");
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  // From the top: scrolled, a button passing under the pinned stage would count as covered.
  await page.evaluate(() => window.scrollTo(0, 0));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the view from above are both in view", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".gp-svg")).toBeInViewport();
  await expect(page.getByText("From straight above")).toBeInViewport();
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
  await type(page, "angle", "0");
  await expect(found(page, "straight")).toBeVisible();
  await context.setOffline(false);
});
