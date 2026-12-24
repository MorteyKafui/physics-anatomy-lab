import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Balancing a metre rule, on the shared simulation screen (ADRs 0049 and 0061).
const ID = "metre-rule";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const slider = (page: Page, name: string) => page.getByRole("slider", { name, exact: true });
/** The rule's tilt now, degrees, right end down. */
const tilt = async (page: Page) => Number(await page.locator(".ru-svg").getAttribute("data-tilt"));

test("the five things to find: moments, a lever, a centre of gravity, the rule weighed, three loads", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(page.locator("[data-watch]")).toContainText("9.8");
  await type(page, "blue-at", "90");
  await expect(found(page, "half")).toContainText("principle of moments");
  await expect(page.locator("[data-watch]")).toContainText("it balances");

  await type(page, "orange-mass", "200");
  await type(page, "orange-at", "45.5");
  await type(page, "blue-mass", "20");
  await type(page, "blue-at", "95");
  await expect(found(page, "lever")).toContainText("20 g at 45.0 cm holds up 200 g at 4.5 cm");

  await type(page, "orange-mass", "0");
  await type(page, "blue-mass", "0");
  await expect(slider(page, "The orange load")).toHaveCount(0);
  await page.getByText("With a brass plate", { exact: true }).click();
  await type(page, "pivot", "60");
  await expect(found(page, "centre")).toContainText("centre of gravity");

  await page.getByText("Plain", { exact: true }).click();
  await type(page, "orange-mass", "60");
  await type(page, "orange-at", "20");
  await type(page, "pivot", "40");
  await expect(found(page, "weigh")).toContainText("about 120 g");

  await type(page, "pivot", "50");
  await type(page, "orange-mass", "120");
  await type(page, "blue-mass", "60");
  await type(page, "blue-at", "70");
  await type(page, "green-mass", "60");
  await type(page, "green-at", "90");
  await expect(found(page, "three")).toContainText(
    "35.3 N cm to the left and 35.3 N cm to the right",
  );
  await expect(readout(page)).toHaveText("120 g, 60 g and 60 g, knife edge at 50.0 cm");
});

test("it falls to its peg, comes level when it balances, and rocks when it is pushed", async ({
  page,
}) => {
  await openSim(page, ID);
  await expect.poll(() => tilt(page)).toBe(-10);
  await type(page, "blue-at", "90");
  await expect.poll(() => tilt(page), { timeout: 30_000 }).toBe(0);
  await button(page, "Give it a push").click();
  await expect(said(page)).toContainText("comes back to level");
  await expect.poll(() => tilt(page)).toBeGreaterThan(1);
  await button(page, "Pause").click();
  const held = await tilt(page);
  await page.waitForTimeout(300);
  expect(await tilt(page)).toBe(held);
});

test("held level it can be loaded, and shows which way it goes only when it is let go", async ({
  page,
}) => {
  await openSim(page, ID);
  await expect.poll(() => tilt(page)).toBe(-10);
  await expect(page.locator('[data-piece="props"]')).toBeHidden();
  await button(page, "Hold it or let go").click();
  await expect(page.locator('[data-piece="props"]')).toBeVisible();
  await expect.poll(() => tilt(page)).toBe(0);
  await expect(page.locator("[data-watch]")).toContainText("which way will it go?");
  await expect(page.locator("[data-happens]")).toContainText("Held level");
  // Balanced or not, nothing is found while it is held.
  await type(page, "blue-at", "90");
  await page.waitForTimeout(600);
  await expect(found(page, "half")).toHaveCount(0);
  await button(page, "Give it a push").click();
  await expect(said(page)).toContainText("The props hold it");
  expect(await tilt(page)).toBe(0);
  await expect(page).toHaveURL(/h=1/);
  await type(page, "blue-at", "95");
  await button(page, "Hold it or let go").click();
  await expect(said(page)).toHaveText("Let go. The right end goes down.");
  await expect.poll(() => tilt(page)).toBe(10);
});

test("which way will it go: a guess is made with the rule held, then it is let go", async ({
  page,
}) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="three"]').click();
  await expect.poll(() => tilt(page)).toBe(0);
  await expect(page.locator(".ru-svg[data-held]")).toHaveCount(1);
  // The sums wait for the guess: they would make it.
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await button(page, "It stays level").click();
  await expect(page.locator("[data-happens]")).toContainText("it balances");
  await expect(page.getByText("Two loads can share the work of one.")).toBeVisible();
  await expect(page.locator(".ru-svg[data-held]")).toHaveCount(0);
  await expect.poll(() => tilt(page)).toBe(0);
});

test("an unmarked load is weighed by balancing it, and nothing on the screen says its mass", async ({
  page,
}) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="load"]').click();
  await expect(page.locator('.ru-value[data-of="blank"]')).toHaveText("?");
  await expect(page.locator('[data-control="blue-mass"]')).toHaveCount(0);
  await expect(page.locator("[data-watch]")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(tool(page, "Turning effects")).toHaveCount(0);
  const answer = page.getByRole("textbox", { name: /The blue load's mass/ });
  await answer.fill("999");
  await answer.press("Enter");
  await expect(page.getByText(/until the rule lies level/)).toBeVisible();
});

test("with motion reduced it is drawn where it comes to rest", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  await expect.poll(() => tilt(page)).toBe(-10);
  await type(page, "blue-at", "90");
  await expect.poll(() => tilt(page)).toBe(0);
});

test("the loads and the stand are dragged, and moved by keys", async ({ page }) => {
  await openSim(page, ID);
  const blue = slider(page, "The blue load");
  await blue.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "blue-at")).toHaveValue("70.5");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(blue).toHaveAttribute(
    "aria-valuetext",
    "At the 65.5 centimetre mark. The left end goes down",
  );
  const stand = slider(page, "The stand's knife edge");
  await stand.focus();
  await page.keyboard.press("Home");
  await expect(box(page, "pivot")).toHaveValue("10.0");
  await type(page, "pivot", "50");

  const at = (await blue.boundingBox())!;
  const bench = (await page.locator(".ru-svg").boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 + bench.width * 0.1, at.y + at.height / 2, {
    steps: 4,
  });
  await page.mouse.up();
  const now = Number(await box(page, "blue-at").inputValue());
  expect(now).toBeGreaterThan(73);
  expect(now).toBeLessThan(80);
  expect((now * 2) % 1).toBe(0);
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?o=60_20.0&b=0_70.0&p=40.0&rule=plain");
  await more(page, "readings");
  await expect(reading(page, "orange")).toHaveText("11.8 N cm left");
  await expect(reading(page, "rule")).toHaveText("11.8 N cm right");
  await expect(reading(page, "blue")).toHaveText("none");
  await expect(readout(page)).toHaveText("60 g and 0 g, knife edge at 40.0 cm");
  await openSim(page, ID, "?o=cat&b=999_-3&p=999");
  await expect(box(page, "orange-mass")).toHaveValue("100");
  await expect(box(page, "blue-at")).toHaveValue("1.0");
  await expect(box(page, "pivot")).toHaveValue("90.0");
});

test("distances and turning effects are measured on the bench", async ({ page }) => {
  await openSim(page, ID);
  const bench = page.locator(".ru-svg");
  await expect(bench.locator(".ru-span")).toHaveCount(2);
  await expect(bench).toContainText("20.0 cm");
  await tool(page, "Distances").click();
  await expect(bench.locator(".ru-span")).toHaveCount(0);
  await tool(page, "Turning effects").click();
  await expect(bench).toContainText("19.6 N cm");
  await expect(bench).toContainText("9.8 N cm");
  await button(page, "Left and right").click();
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  await type(page, "green-mass", "50");
  for (const part of ["see", "readings", "why", "walk", "puzzles"] as const) await more(page, part);
  await page.evaluate(() => window.scrollTo(0, 0));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the whole rule is in view, and nothing runs off the side", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".ru-svg")).toBeInViewport({ ratio: 1 });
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
  await type(page, "blue-at", "90");
  await expect(found(page, "half")).toBeVisible();
  await context.setOffline(false);
});
