import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The force on a wire between two magnets, weighed on a balance, on the shared screen (ADR 0061).
const ID = "force-on-a-wire";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const grams = (page: Page) => page.locator('.fw-svg [data-digits="grams"]');
const shown = async (page: Page) =>
  parseFloat((await grams(page).textContent())!.replace("−", "-"));

test("the four things to find: twice the push, less than zero, none at all, and a wire too long", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  const first = await shown(page);
  await type(page, "current", "8");
  await expect(found(page, "double")).toContainText("Twice the current, twice the push");
  expect((await shown(page)) / first).toBeCloseTo(2, 1);

  await button(page, "Reverse the current").click();
  await expect(said(page)).toContainText("the balance shows less");
  await expect(found(page, "down")).toContainText("the magnets are lifted a little");
  expect(await shown(page)).toBeLessThan(0);
  await button(page, "Swap the magnets").click();
  await expect(said(page)).toContainText("pushed down onto the balance");

  await type(page, "angle", "0");
  await expect(grams(page)).toHaveText("0.00 g");
  await expect(found(page, "nothing")).toContainText("lies along the field");

  await type(page, "angle", "90");
  await type(page, "wire", "5");
  // A set-up counts once it has rested.
  await page.waitForTimeout(600);
  await type(page, "wire", "10");
  await expect(found(page, "long")).toContainText("from 5 cm to 10 cm it is only 1.");
});

test("the wire is turned by dragging it, and stops before it touches the magnets", async ({
  page,
}) => {
  await openSim(page, ID, "?i=5&l=6&a=90&d=4");
  const card = (await page.locator(".fw-card").boundingBox())!;
  const [x, y] = [card.x + card.width / 2, card.y + card.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y, { steps: 4 });
  await expect.poll(async () => Number(await box(page, "angle").inputValue())).toBeLessThan(85);
  await page.mouse.move(x + 400, y, { steps: 4 });
  await page.mouse.up();
  await expect(box(page, "angle")).toHaveValue("54");
  await expect(page.locator('[data-control="angle"]')).toContainText("would touch the magnets");
});

test("the field is drawn, bends with the wire's own, and is put away", async ({ page }) => {
  await openSim(page, ID, "?i=10&l=3&a=90&d=4");
  const lines = page.locator(".fw-lines");
  await expect(lines).toHaveAttribute("d", /^M/);
  const straight = await lines.getAttribute("d");
  await more(page, "see");
  await page.getByText("Add the wire's own field, drawn stronger than it is").click();
  await expect(lines).not.toHaveAttribute("d", straight!);
  await expect(page.locator(".fw-in-title")).toContainText("drawn stronger than it is");
  await expect(page.locator(".fw-dot")).toHaveCount(1);
  await button(page, "Reverse the current").click();
  await expect(page.locator(".fw-cross")).toHaveCount(1);
  await tool(page, "Field lines").click();
  await expect(lines).toHaveAttribute("d", "");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?i=5&l=2&a=30&d=3&n=right");
  await more(page, "readings");
  await expect(reading(page, "field")).toHaveText("86.3 mT");
  await expect(reading(page, "formula")).toHaveText("4.32 mN");
  await expect(reading(page, "way")).toHaveText("down");
  await expect(readout(page)).toHaveText(/^5\.0 A, 2 cm, 30°: −0\.4\d g$/);
  for (const name of ["Length", "Angle", "Current"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now")).toBeVisible();
  }
  await openSim(page, ID, "?i=1e9&l=-4&a=x&d=&n=up");
  await expect(box(page, "current")).toHaveValue("10.0");
  await expect(box(page, "wire")).toHaveValue("1.0");
  await expect(box(page, "angle")).toHaveValue("90");
});

test("a current is found by weighing it, and nothing on the screen says it", async ({ page }) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="weigh"]').click();
  await expect(box(page, "current")).toHaveCount(0);
  await expect(page.locator('.fw-svg [data-digits="amps"]')).toHaveText("? A");
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(readout(page)).toHaveCount(0);
  const note = (await page.locator('[data-control="gap"]').textContent())!;
  const field = Number(/B = ([\d.]+) mT/.exec(note)![1]);
  const current = ((await shown(page)) * 9.81) / (field * 0.03);
  const puzzle = page.locator('[data-puzzle="weigh"]');
  await puzzle.getByRole("textbox").fill(current.toFixed(2));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 9.00 A.");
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

test("on a phone the bench and the field are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".fw-svg")).toBeInViewport();
  await expect(page.locator(".fw-in svg")).toBeInViewport();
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
  await type(page, "current", "8");
  await expect(found(page, "double")).toBeVisible();
  await context.setOffline(false);
});
