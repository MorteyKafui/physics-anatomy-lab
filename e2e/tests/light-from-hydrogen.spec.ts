import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Hydrogen's lines through a spectroscope, and its levels, on the shared screen (ADR 0061).
const ID = "light-from-hydrogen";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("the four things to find: the red line, a jump, light not to be seen, and heavy hydrogen", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await type(page, "angle", "23.2");
  await expect(found(page, "red")).toContainText("656.47 nm");
  await expect(page.locator('.lh-in [data-seen="3-1"]')).toBeVisible();
  await type(page, "angle", "16.95");
  await type(page, "from", "4");
  await type(page, "to", "2");
  await expect(found(page, "jump")).toContainText("486.27 nm");
  await type(page, "to", "1");
  await expect(found(page, "unseen")).toContainText("ultraviolet");
  await page.waitForTimeout(600);
  await button(page, "Heavy hydrogen").click();
  await expect(found(page, "heavy")).toContainText("656.29 nm");
});

test("the telescope is dragged round the table, and goes on from line to line", async ({
  page,
}) => {
  await openSim(page, ID);
  const scope = (await page.locator('[data-kind="telescope"] .lh-eye').first().boundingBox())!;
  const [x, y] = [scope.x + scope.width / 2, scope.y + scope.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 40, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Number(await box(page, "angle").inputValue())).toBeGreaterThan(14);
  await button(page, "Point it straight on").click();
  await expect(box(page, "angle")).toHaveValue("0.00");
  await button(page, "On to the next line").click();
  await expect(said(page)).toContainText("violet line is on the cross-wire");
  await expect(page.locator('[data-digits="angle"]')).toContainText("13.80°");
});

test("the levels are put away, and a jump is always down", async ({ page }) => {
  await openSim(page, ID, "?from=3&to=2");
  await expect(page.locator("[data-levels]")).toHaveCount(1);
  await expect(page.locator("[data-level][data-on]")).toHaveCount(2);
  await type(page, "to", "4");
  await expect(box(page, "from")).toHaveValue("5");
  await type(page, "from", "2");
  await expect(box(page, "to")).toHaveValue("1");
  // The electron falls again and again, until it is paused.
  const place = () => page.locator(".lh-in [data-electron]").getAttribute("cy");
  const top = await place();
  await expect.poll(place).not.toBe(top);
  await button(page, "Pause").click();
  await page.waitForTimeout(150);
  const stopped = await place();
  await page.waitForTimeout(400);
  expect(await place()).toBe(stopped);
  await tool(page, "Levels").click();
  await expect(page.locator("[data-levels]")).toHaveCount(0);
});

test("the readings are the model's, and nonsense in a link is kept in range", async ({ page }) => {
  await openSim(page, ID, "?a=23.2&from=3&to=2");
  await more(page, "readings");
  await expect(reading(page, "wavelength")).toHaveText("656.47 nm");
  await expect(reading(page, "energy")).toHaveText("1.889 eV");
  await expect(reading(page, "level")).toHaveText("−1.511 eV");
  await expect(readout(page)).toContainText("23.20°, 3 → 2: 656.47 nm");
  for (const name of ["Lines", "Straight line", "Spectrum"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now")).toBeVisible();
  }
  await openSim(page, ID, "?a=1e9&n=7&gas=x&from=2&to=99");
  await expect(box(page, "angle")).toHaveValue("60.00");
  await expect(box(page, "from")).toHaveValue("2");
  await expect(box(page, "to")).toHaveValue("1");
});

test("a grating is measured with the red line, and nothing says how fine it is", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="grating"]').click();
  await expect(page.locator('[data-control="grating"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator(".lh-in-title")).not.toContainText("nm");
  await type(page, "angle", "31.7");
  await expect(page.locator('.lh-in [data-seen="3-1"]')).toBeVisible();
  const puzzle = page.locator('[data-puzzle="grating"]');
  await puzzle
    .getByRole("textbox")
    .fill(((1e6 * Math.sin((31.7 * Math.PI) / 180)) / 656.47).toFixed(0));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 800");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "see");
  await page.getByText("Letters on the parts").click();
  await expect(page.locator(".lh-svg [data-tag]")).toHaveCount(6);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?a=23.2&from=3&to=2");
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and what is seen are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".lh-svg")).toBeInViewport();
  await expect(page.locator(".lh-in svg")).toBeInViewport();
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
  await type(page, "angle", "23.2");
  await expect(found(page, "red")).toBeVisible();
  await context.setOffline(false);
});
