import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, type } from "./sims";

// Planets and orbits: the bodies themselves (ADR 0065), and a run that counts in years.
const ID = "planets-and-orbits";
const time = async (page: Page) =>
  Number((await page.locator("[data-clock]").textContent())!.replace(" years", ""));
const press = (page: Page, name: "Let it go" | "Take it back") =>
  page.getByRole("button", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** Where the planet is on the drawing. */
const planet = async (page: Page) => {
  const at = await page.locator("[data-planet]").getAttribute("transform");
  return /translate\(([-\d.]+) ([-\d.]+)\)/.exec(at!)!.slice(1).map(Number) as [number, number];
};

test("let go, it goes round, sweeping slices, and Step moves it by the same clock", async ({
  page,
}) => {
  await openSim(page, ID);
  const start = await planet(page);
  await expect(page.locator("[data-areas] path")).toHaveCount(0);
  await press(page, "Let it go").click();
  await expect.poll(() => page.locator("[data-areas] path").count()).toBeGreaterThan(3);
  await button(page, "Pause").click();
  const [t, at] = [await time(page), await planet(page)];
  expect(at).not.toEqual(start);
  await page.waitForTimeout(300);
  expect(await planet(page)).toEqual(at);
  await button(page, "Step").click();
  expect(await time(page)).toBeCloseTo(t + 0.02, 1);
  await press(page, "Take it back").click();
  expect(await planet(page)).toEqual(start);
});

test("after a whole year it is back where it started", async ({ page }) => {
  // With motion reduced a step at a time is all that moves it: 34 steps of 0.02 is T, 0.68 years.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  const start = await planet(page);
  for (let i = 0; i < 34; i++) await button(page, "Step").click();
  expect(await time(page)).toBe(0.68);
  const end = await planet(page);
  expect(Math.hypot(end[0] - start[0], end[1] - start[1])).toBeLessThan(12);
  await expect(page.locator("[data-areas] path")).toHaveCount(12);
});

test("too fast, it leaves the drawing, stops there and says so", async ({ page }) => {
  await openSim(page, ID, "?v=60");
  await expect(page.locator("[data-watch]")).toContainText("it never comes back");
  await button(page, "1 year/s").click();
  await press(page, "Let it go").click();
  await expect(said(page)).toContainText("It has left for good", { timeout: 10_000 });
  const t = await time(page);
  await page.waitForTimeout(300);
  expect(await time(page)).toBe(t);
  // Just under escape it would come back, after a very long time.
  await type(page, "speed", "41");
  await press(page, "Let it go").click();
  await expect(said(page)).toContainText("It would be back after", { timeout: 10_000 });
});

test("the five things to find: a circle, no gravity, escape, further out, a heavier star", async ({
  page,
}) => {
  await openSim(page, ID);
  await type(page, "speed", "29.8");
  await expect(found(page, "circle")).toContainText("once round in 1.00 years");
  await press(page, "Let it go").click();
  await button(page, "Turn gravity off").click();
  await expect(found(page, "gravity")).toContainText("Straight on, at the 29.8 km/s it had");
  await type(page, "speed", "43");
  await expect(found(page, "away")).toContainText("√2 times the 29.8 km/s");
  await type(page, "speed", "29.8");
  await page.waitForTimeout(500);
  await type(page, "distance", "2");
  await type(page, "speed", "21.1");
  await expect(found(page, "further")).toContainText("the year grew from 1.00 to 2.8");
  await type(page, "star", "2");
  await type(page, "speed", "29.8");
  await expect(found(page, "heavier")).toContainText("29.8 km/s instead of 21.1");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?v=29.8&r=1.00&m=1.0");
  await more(page, "readings");
  await expect(reading(page, "kind")).toHaveText("A circle");
  await expect(reading(page, "circle")).toHaveText("29.8 km/s");
  await expect(reading(page, "escape")).toHaveText("42.1 km/s");
  await expect(readout(page)).toHaveText("v = 29.8 km/s, T = 1.00 years");
  await openSim(page, ID, "?v=9999&r=cat&m=-4");
  await expect(box(page, "speed")).toHaveValue("90.0");
  await expect(box(page, "distance")).toHaveValue("1.00");
  await expect(box(page, "star")).toHaveValue("0.5");
});

test("gravity turned off as it moves: the run goes on, straight, and comes back on when it is held", async ({
  page,
}) => {
  await openSim(page, ID, "?v=29.8");
  await press(page, "Let it go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.1);
  await button(page, "Turn gravity off").click();
  await expect(press(page, "Take it back")).toBeVisible();
  await expect(button(page, "Gravity is off")).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator("[data-watch]")).toContainText("29.8 km/s, straight on");
  await expect(page.locator("[data-happens]")).toContainText("d = v × t");
  await expect(said(page)).toContainText("It went straight on", { timeout: 10_000 });
  // The slices stop where the pull did, and the pull's arrow is gone.
  await expect(page.locator('[data-arrow="pull"]')).toHaveCount(0);
  await press(page, "Take it back").click();
  await expect(button(page, "Turn gravity off")).toBeVisible();
  await expect(page.locator("[data-watch]")).toContainText("1.00 years once round");
});

test("too slow, it falls into its star, and the named paths and planets are a press away", async ({
  page,
}) => {
  await openSim(page, ID);
  const cases = page.locator('[data-control="cases"]');
  await expect(cases.getByRole("button", { name: "An ellipse" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // A circle is the first thing to find, so nothing offers it yet.
  await expect(cases.getByRole("button", { name: "A circle" })).toHaveCount(0);
  await cases.getByRole("button", { name: "Falls in" }).click();
  await expect(page.locator("[data-watch]")).toContainText("0.18 years until it falls in");
  await press(page, "Let it go").click();
  await expect(said(page)).toContainText("It has fallen into the star", { timeout: 10_000 });
  await cases.getByRole("button", { name: "Mars" }).click();
  await expect(page.locator("[data-happens]")).toContainText("Mars, starting from its nearest");
  await expect(page.locator("[data-watch]")).toContainText("1.87 years once round");
  await type(page, "speed", "25.3");
  await expect(found(page, "circle")).toBeVisible();
  await expect(cases.getByRole("button", { name: "A circle" })).toBeVisible();
});

test("a satellite round the Earth: its own units and things to find, up to one that keeps still", async ({
  page,
}) => {
  await openSim(page, ID);
  await button(page, "A satellite round the Earth").click();
  await expect(page.getByRole("heading", { name: /satellite fall down/ })).toBeVisible();
  await expect(page.locator("[data-watch]")).toContainText("hours once round");
  await expect(button(page, "1 hour/s")).toHaveAttribute("aria-pressed", "true");
  await type(page, "fast", "4.46");
  await expect(found(page, "level")).toContainText("once round in 7.8");
  await type(page, "fast", "2");
  await expect(found(page, "lands")).toContainText("lands after");
  await button(page, "4 hours/s").click();
  await press(page, "Let it go").click();
  await expect(said(page)).toContainText("It has hit the ground", { timeout: 10_000 });
  await type(page, "out", "42.2");
  await type(page, "fast", "3.07");
  await expect(found(page, "still")).toContainText("with the Earth");
  await expect(page.locator("[data-happens]")).toContainText("It stays over the same place");
  // Let go, it keeps to the line that stands on one place of the turning Earth.
  await press(page, "Let it go").click();
  await expect.poll(() => page.locator("[data-clock]").textContent()).toMatch(/^[3-9]\./);
  await button(page, "Pause").click();
  const [x, y] = await planet(page);
  const up = await page.locator(".or-up").getAttribute("d");
  const [tx, ty] = up!.split("L")[1]!.split(" ").map(Number) as [number, number];
  expect(Math.hypot(tx - x, ty - y)).toBeLessThan(3);
  // The link opens on it, and the planet is where it was left.
  await expect(page).toHaveURL(/c=earth&u=42.2&f=3.07/);
  await button(page, "A planet round a star").click();
  await expect(box(page, "speed")).toHaveValue("25.0");
});

test("the nearest and furthest points and the empty focus can be shown", async ({ page }) => {
  await openSim(page, ID, "?v=35");
  await more(page, "see");
  await expect(page.locator("[data-marks] text")).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Nearest, furthest, and the two foci" }).check();
  await expect(page.locator("[data-marks]")).toContainText("nearest 1.00 AU");
  await expect(page.locator("[data-marks]")).toContainText("empty focus");
});

test("a grey star is weighed from its planet's year, and nothing on the screen says its mass", async ({
  page,
}) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="star"]').click();
  for (const away of ["star", "round", "cases"])
    await expect(page.locator(`[data-control="${away}"]`)).toHaveCount(0);
  await expect(page.locator("[data-watch]")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator('[data-star] circle[fill*="grey"]')).toHaveCount(2);
  const answer = page.getByRole("textbox", { name: /The star's mass/ });
  await answer.fill("9");
  await answer.press("Enter");
  await expect(
    page.getByText(/That time is the planet's year|is the planet's year, T/),
  ).toBeVisible();
});

test("the graphs count in years, and one that never comes back has no point on Kepler's", async ({
  page,
}) => {
  await openSim(page, ID);
  await expect(page.locator("[data-track] text").filter({ hasText: "Time (years)" })).toHaveCount(
    1,
  );
  await button(page, "Energy").click();
  await expect(page.locator('[data-track="energy"] .line')).toHaveCount(3);
  await button(page, "Kepler's law").click();
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  await type(page, "speed", "50");
  await expect(page.locator(".sim-graph .now")).toHaveCount(0);
});

test("its speed is set by dragging and by keys, and Enter lets it go", async ({ page }) => {
  await openSim(page, ID);
  const space = page.getByRole("slider", { name: /^Planets and orbits\./ });
  await space.focus();
  await page.keyboard.press("ArrowUp");
  await expect(box(page, "speed")).toHaveValue("25.1");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(space).toHaveAttribute("aria-valuetext", "Starts at 30.1 kilometres per second");
  await page.keyboard.press("Enter");
  await expect(press(page, "Take it back")).toBeVisible();
  const at = (await space.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height * 0.6 - 50, { steps: 5 });
  await page.mouse.up();
  await expect(press(page, "Let it go")).toBeVisible();
  expect(Number(await box(page, "speed").inputValue())).toBeCloseTo(40.1, 0);
});

for (const [of, query] of [
  ["planet", ""],
  ["satellite", "?c=earth"],
] as const)
  test(`every part of the ${of} open and running, it has no serious accessibility issues`, async ({
    page,
  }) => {
    await openSim(page, ID, query);
    for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
    await page.getByRole("checkbox", { name: "Nearest, furthest, and the two foci" }).check();
    await press(page, "Let it go").click();
    await page.waitForTimeout(500);
    await button(page, "Pause").click();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
    ).toEqual([]);
  });

test("on a phone nothing runs past the side, and the note on scale can be read", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.getByText("drawn much bigger than they are")).toBeInViewport();
  await press(page, "Let it go").click();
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
  await press(page, "Let it go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.05);
  await context.setOffline(false);
});
