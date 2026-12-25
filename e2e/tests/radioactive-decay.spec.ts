import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// A source, a Geiger tube and a counter, on the shared screen (ADR 0061).
const ID = "radioactive-decay";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const digits = (page: Page, name: string) => page.locator(`.rd-svg [data-digits="${name}"]`);
const gone = (page: Page) => page.locator('.rd-nucleus[data-nucleus="gone"]').count();

test("the counter counts as the nuclei decay, until five half-lives have gone by", async ({
  page,
}) => {
  await openSim(page, ID, "?of=radon&n=20000&d=2&run=1");
  await expect(digits(page, "counts")).toHaveText("0");
  await expect(page.locator(".rd-nucleus")).toHaveCount(400);
  expect(await gone(page)).toBe(0);
  await button(page, "50× faster").click();
  await button(page, "Start counting").click();
  await expect(page.locator("[data-flies]").first()).toBeVisible();
  await expect(said(page)).toContainText("Five half-lives have gone by", { timeout: 15_000 });
  const counted = await digits(page, "counts").textContent();
  expect(Number(counted!.replace(/\s/g, ""))).toBeGreaterThan(1000);
  expect(await gone(page)).toBeGreaterThan(375);
  // The key keeps its own two colours.
  await expect(page.locator('.rd-key [data-nucleus="gone"]')).toHaveText("Decayed");
  // The same source again is the same run; a fresh one is another.
  await button(page, "Start again").click();
  await expect(digits(page, "counts")).toHaveText("0");
  await button(page, "Start counting").click();
  await expect(said(page)).toContainText("Five half-lives have gone by", { timeout: 15_000 });
  await expect(digits(page, "counts")).toHaveText(counted!);
});

test("the four things to find: twice as far, only 20, a fresh one, and too fast to count", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await type(page, "distance", "6");
  await expect(found(page, "far")).toContainText("four times the area");
  const nuclei = page.locator('[data-control="nuclei"]');
  await nuclei.getByText("20", { exact: true }).click();
  await expect(found(page, "few")).toContainText("The curve is an average");
  await expect(page.locator(".rd-nucleus")).toHaveCount(20);
  await page.waitForTimeout(600);
  await button(page, "Take a fresh source").click();
  await expect(said(page)).toContainText("A fresh source");
  await expect(found(page, "fresh")).toContainText("chance every time");
  await nuclei.locator("button, label").last().click();
  await type(page, "distance", "1");
  await expect(found(page, "missed")).toContainText("3589 /s reach the tube");
});

test("the tube is slid along its rail by dragging it, and no further than the rail goes", async ({
  page,
}) => {
  await openSim(page, ID);
  const tube = (await page.locator("[data-tube]").boundingBox())!;
  const [x, y] = [tube.x + tube.width / 2, tube.y + tube.height / 2];
  const far = async () => Number(await box(page, "distance").inputValue());
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 30, y, { steps: 4 });
  await expect.poll(far).toBeGreaterThan(3.5);
  await page.mouse.move(x - 900, y, { steps: 4 });
  await expect.poll(far).toBe(10);
  await page.mouse.move(x + 900, y, { steps: 4 });
  await page.mouse.up();
  await expect.poll(far).toBe(1);
});

test("the readings are the model's, the nuclei are put away, and nonsense is kept in range", async ({
  page,
}) => {
  await openSim(page, ID, "?of=protactinium&n=20000&d=3&run=1");
  await more(page, "readings");
  await expect(reading(page, "half")).toHaveText("69.5 s");
  await expect(reading(page, "activity")).toHaveText("199 /s");
  await expect(reading(page, "arrive")).toHaveText("7.5 /s");
  await expect(readout(page)).toContainText("69.5 s, 3.0 cm: 7.5 /s");
  for (const name of ["Distance", "Missed", "Count rate", "Nuclei left"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now").first()).toBeAttached();
  }
  await tool(page, "Nuclei").click();
  await expect(page.locator(".rd-nucleus")).toHaveCount(0);
  await openSim(page, ID, "?of=cheese&n=7&d=1e9&run=-5");
  await expect(box(page, "distance")).toHaveValue("10.0");
  await expect(readout(page)).toContainText("69.5 s");
});

test("an unmarked source is known by its half-life, and nothing on the screen says it", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="source"]').click();
  await expect(page.locator('[data-control="source"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator(".rd-nucleus")).toHaveCount(0);
  await expect(button(page, "Nuclei left")).toHaveCount(0);
  await expect(page.locator(".rd-in")).toContainText("hidden until you have found");
  const puzzle = page.locator('[data-puzzle="source"]');
  await puzzle.getByRole("textbox").fill("138");
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 140");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "see");
  await page.getByText("Letters on the parts").click();
  await expect(page.locator(".rd-svg [data-tag]")).toHaveCount(4);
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

test("on a phone the bench and the nuclei are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".rd-svg")).toBeInViewport();
  await expect(page.locator(".rd-in svg")).toBeInViewport();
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
  await type(page, "distance", "6");
  await expect(found(page, "far")).toBeVisible();
  await context.setOffline(false);
});
