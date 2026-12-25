import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// A block let down into a liquid, weighed from above and from below, on the shared screen (ADR 0061).
const ID = "floating-and-sinking";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const digits = (page: Page, name: string) => page.locator(`.fl-svg [data-digits="${name}"]`);
const choose = (page: Page, control: string, name: RegExp) =>
  page.locator(`[data-control="${control}"]`).getByText(name).click();

test("the four things to find: the most upthrust, a ship, riding higher, and mercury", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(digits(page, "newtons")).toHaveText("3.81 N");
  await type(page, "down", "6");
  await expect(found(page, "most")).toContainText("The upthrust is 1.41 N");
  await expect(digits(page, "newtons")).toHaveText("2.40 N");
  await expect(digits(page, "grams")).toHaveText("143.7 g");

  await choose(page, "material", /^Iron/);
  await type(page, "hollow", "90");
  await expect(found(page, "ship")).toContainText("That is how a ship floats");
  await expect(digits(page, "newtons")).toHaveText("0.00 N");
  await expect(page.locator(".fl-thread")).toHaveAttribute("data-slack", "");
  await page.waitForTimeout(600);
  await choose(page, "liquid", /^Glycerol/);
  await expect(found(page, "higher")).toContainText("It was 79% under and is now 62%");
  await type(page, "hollow", "0");
  await choose(page, "liquid", /^Mercury/);
  await expect(found(page, "mercury")).toContainText("13.55");
});

test("the block is dragged down and up, and a floating one goes no deeper", async ({ page }) => {
  await openSim(page, ID, "?of=aluminium&in=water&d=1");
  const drag = async (by: number) => {
    const b = (await page.locator('.fl-svg [data-side="front"]').first().boundingBox())!;
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + by, { steps: 5 });
    await page.mouse.up();
  };
  const down = async () => Number(await box(page, "down").inputValue());
  await drag(30);
  await expect.poll(down).toBeGreaterThan(1.5);
  await drag(-300);
  await expect.poll(down).toBe(0);
  await choose(page, "material", /^Pine/);
  await drag(300);
  await expect(page.locator('[data-control="down"]')).toContainText("It floats 2.0 cm deep");
  await expect(digits(page, "newtons")).toHaveText("0.00 N");
  // Taken hold of again, it comes up from where it floats.
  await drag(-300);
  await expect.poll(down).toBe(0);
});

test("the button lowers it halfway and lifts it out again", async ({ page }) => {
  await openSim(page, ID);
  await button(page, "Lower it in").click();
  await expect(said(page)).toContainText("The block is partly under");
  await expect(box(page, "down")).toHaveValue("2.0");
  await button(page, "Lift it out").click();
  await expect(digits(page, "grams")).toHaveText("0.0 g");
});

test("the readings are the model's, the pressure is put away, and nonsense is kept in range", async ({
  page,
}) => {
  await openSim(page, ID, "?of=pine&in=water&h=3&d=5");
  await more(page, "readings");
  await expect(reading(page, "weight")).toHaveText("0.53 N");
  await expect(reading(page, "aside")).toHaveText("54.1 cm³");
  await expect(reading(page, "is")).toHaveText("The block floats");
  await expect(readout(page)).toHaveText("5.0 cm: 0.00 N, 54.0 g");
  for (const name of ["Upthrust", "Newtonmeter"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now")).toBeVisible();
  }
  const presses = page.locator(".fl-press");
  await expect(presses).toHaveAttribute("d", /^M/);
  await tool(page, "Pressure").click();
  await expect(presses).toHaveAttribute("d", "");
  await openSim(page, ID, "?of=unmarked&in=soup&h=99&hole=-3&d=1e9");
  await expect(box(page, "down")).toHaveValue("10.0");
  await expect(box(page, "height")).toHaveValue("4.5");
  await expect(digits(page, "newtons")).toHaveText("2.70 N");
});

test("a painted metal's density is found from two readings, and nothing says it", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="metal"]').click();
  await expect(page.locator('[data-control="material"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  const read = async () => parseFloat((await digits(page, "newtons").textContent())!);
  const air = await read();
  await type(page, "down", "5");
  await expect.poll(read).toBeLessThan(air);
  const puzzle = page.locator('[data-puzzle="metal"]');
  await puzzle.getByRole("textbox").fill(((0.998 * air) / (air - (await read()))).toFixed(2));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 11.34");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "see");
  await page.getByText("Letters on the parts").click();
  await expect(page.locator(".fl-svg [data-tag]")).toHaveCount(5);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?d=5");
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the forces are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".fl-svg")).toBeInViewport();
  await expect(page.locator(".fl-in svg")).toBeInViewport();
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
  await type(page, "down", "6");
  await expect(found(page, "most")).toBeVisible();
  await context.setOffline(false);
});
