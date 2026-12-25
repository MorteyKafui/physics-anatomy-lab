import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The electric field, round spheres and between plates, on the shared simulation screen (ADR 0061).
const ID = "electric-field";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const watch = (page: Page) => page.locator("[data-watch] > span");
const thing = (page: Page, what: string) => page.locator(`.ef-map [data-move="${what}"]`);
const lines = (page: Page) =>
  page.locator(".ef-lines").evaluate((el) => (el.getAttribute("d")!.match(/M/g) ?? []).length);
/** Drags a thing on the map by so many centimetres, right and up. */
async function drag(page: Page, what: string, right: number, up: number) {
  const at = (await thing(page, what).boundingBox())!;
  const map = await page
    .locator(".ef-map > svg")
    .evaluate((el) => (el as SVGSVGElement).getScreenCTM()!.a);
  const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + right * map, y - up * map, { steps: 6 });
  await page.mouse.up();
}

test("round spheres: a quarter from twice as far, nothing between two alike, 0 V in a strong field, and a pull", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(watch(page)).toHaveText("12.5");
  await type(page, "px", "12");
  await expect(watch(page)).toHaveText("3.12");
  await expect(found(page, "far")).toContainText("a quarter: 12.5 kV/m became 3.12 kV/m");

  await button(page, "Charges alike").click();
  await type(page, "py", "0");
  await type(page, "px", "0");
  await expect(watch(page)).toHaveText("0");
  await expect(found(page, "nothing")).toContainText("equal and opposite");

  await button(page, "Opposite charges").click();
  await type(page, "px", "0");
  await expect(found(page, "zero")).toContainText("both push the same way");

  await type(page, "q0", "10");
  await type(page, "q1", "1");
  await type(page, "apart", "4.5");
  await expect(found(page, "pulled")).toContainText("+10 and +1 nC pull together");
  await expect(page.locator('[data-row="push"]')).toContainText("together");
});

test("between plates: the same everywhere, double at half the distance, and weak past the edge", async ({
  page,
}) => {
  await openSim(page, ID, "?look=plates&p=0_0&d=12&v=3000");
  await expect(page.locator(".ef-svg [data-supply]")).toHaveText("3000 V");
  await type(page, "px", "3");
  await expect(found(page, "same")).toContainText("evenly spaced");
  await type(page, "gap", "6");
  await type(page, "px", "0");
  await expect(found(page, "closer")).toContainText("The field doubled");
  await type(page, "py", "15");
  await expect(found(page, "edge")).toContainText("V ÷ d says 50.0 kV/m");
  await expect(page.locator("[data-happens]")).toContainText("Past the edge");
  await button(page, "Put the probe in the middle").click();
  await expect(page.locator("[data-happens]")).toContainText("as the formula says");
});

test("a sphere and the probe are dragged on the map and on the bench, and moved with the keys", async ({
  page,
}) => {
  await openSim(page, ID);
  await drag(page, "probe", 6, 0);
  await expect(box(page, "px")).toHaveValue("12.0");
  await thing(page, "probe").focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(box(page, "px")).toHaveValue("11.5");
  await expect(box(page, "py")).toHaveValue("2.0");
  // A sphere pushed onto the probe moves it clear of the metal.
  await drag(page, "0", 11.5, 2);
  const [ball, probe] = await Promise.all([
    thing(page, "0").getAttribute("transform"),
    thing(page, "probe").getAttribute("transform"),
  ]);
  const at = (text: string | null) => text!.match(/-?[\d.]+/g)!.map(Number) as [number, number];
  const [[ax, ay], [bx, by]] = [at(ball), at(probe)];
  expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThan(2.4);

  // On the bench: the probe's own drawing, by its tip.
  await openSim(page, ID, "?p=8_0");
  const tip = (await page.locator('.ef-svg [data-thing="probe"]').boundingBox())!;
  await page.mouse.move(tip.x + tip.width * 0.45, tip.y + 3);
  await page.mouse.down();
  await page.mouse.move(tip.x + tip.width * 0.45 + 30, tip.y + 3, { steps: 4 });
  await page.mouse.up();
  await expect(box(page, "px")).not.toHaveValue("8.0");
});

test("there are more lines for more charge, and none for none; swapping signs turns the arrows", async ({
  page,
}) => {
  await openSim(page, ID);
  expect(await lines(page)).toBe(8);
  await type(page, "q0", "10");
  await expect.poll(() => lines(page)).toBe(16);
  await button(page, "Swap plus and minus").click();
  await expect(said(page)).toContainText("every arrow has turned round");
  await expect(box(page, "q0")).toHaveValue("-10.0");
  await expect(button(page, "One negative")).toHaveAttribute("aria-pressed", "true");
  await type(page, "q0", "0");
  await expect.poll(() => lines(page)).toBe(0);
  await expect(page.locator("[data-happens]")).toContainText("no field anywhere");
});

test("equal volts, each sphere's own part, the pushes and the charge can be shown", async ({
  page,
}) => {
  await openSim(page, ID, "?p=3_5&a=-6_0_5&b=6_0_-5");
  await expect(page.locator(".ef-levels")).toHaveAttribute("d", "");
  await tool(page, "Equal volts").click();
  await expect(page.locator(".ef-levels")).toHaveAttribute("d", /^M/);
  await expect(page.locator(".ef-here")).toHaveAttribute("d", /^M/);
  await more(page, "see");
  const arrows = page.locator(".ef-arrow");
  await expect(arrows).toHaveCount(1);
  await page.getByText("What each sphere alone would do at the probe").click();
  await expect(arrows).toHaveCount(3);
  await page.getByText("How hard the spheres push each other").click();
  await expect(arrows).toHaveCount(5);
  await expect(page.locator(".ef-charge")).toHaveCount(16);
  await page.getByText("Charge on the metal").click();
  await expect(page.locator(".ef-charge")).toHaveCount(0);
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?p=0_0&a=-6_0_5&b=6_0_5");
  await more(page, "readings");
  await expect(reading(page, "field")).toHaveText("0 kV/m");
  await expect(reading(page, "coulomb")).toHaveText("15.6 µN");
  await expect(reading(page, "push")).toHaveText("15.3 µN");
  await expect(readout(page)).toHaveText(/^0 kV\/m, 1[45]\d\d V$/);
  await button(page, "Volts").click();
  await expect(
    page.getByText("The steeper it is").or(page.getByText("Volts along the same line")),
  ).toBeVisible();
  // Nonsense leaves the opening set-up; two spheres in one place are parted.
  await openSim(page, ID, "?look=cat&p=x_y&a=1_2");
  await expect(watch(page)).toHaveText("12.5");
  await openSim(page, ID, "?a=0_0_5&b=0_0_5");
  await expect(box(page, "apart")).toHaveValue("4.5");
});

test("an unmarked charge is found with the probe, and nothing on the screen says it", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="unmarked"]').click();
  await expect(box(page, "q0")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(tool(page, "Field lines")).toHaveCount(0);
  await expect(page.locator(".ef-charge")).toHaveCount(0);
  await expect(thing(page, "0")).toHaveAttribute("aria-label", "Sphere A, charge not marked");
  await expect(page.locator(".ef-svg")).not.toHaveAttribute("aria-label", /9/);
  const field = Number(await watch(page).textContent());
  const puzzle = page.locator('[data-puzzle="unmarked"]');
  await puzzle.getByRole("textbox").fill(((field * 64) / 90).toFixed(2));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 9.00 nC.");
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?p=3_5&a=-6_0_5&b=6_0_-5");
  await tool(page, "Equal volts").click();
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the map are both in view, with the reading inside the map", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".ef-svg")).toBeInViewport();
  const map = (await page.locator(".ef-map").boundingBox())!;
  for (const x of ["6", "16", "-16", "0"]) {
    await type(page, "px", x);
    const text = (await page.locator(".ef-reads").boundingBox())!;
    expect(text.x).toBeGreaterThanOrEqual(map.x - 1);
    expect(text.x + text.width).toBeLessThanOrEqual(map.x + map.width + 1);
  }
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
  await type(page, "px", "12");
  await expect(found(page, "far")).toBeVisible();
  await context.setOffline(false);
});
