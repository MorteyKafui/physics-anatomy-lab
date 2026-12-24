import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// A trolley on a ramp, on the shared simulation screen (ADRs 0049, 0061, 0065 and 0068).
const ID = "trolley-on-a-ramp";
const time = async (page: Page) =>
  Number((await page.locator("[data-clock]").textContent())!.replace(/[^\d.]/g, ""));
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** Where the trolley is drawn, m from the sensor. */
const place = async (page: Page) =>
  Number(await page.locator('[data-draw="trolley"]').getAttribute("data-at"));
const dots = async (page: Page) =>
  ((await page.locator('[data-draw="marks"]').innerHTML()).match(/M/g) ?? []).length;

test("let go, it rolls, leaves its dots, stops at the bottom and says how it went", async ({
  page,
}) => {
  await openSim(page, ID);
  expect(await place(page)).toBeCloseTo(0.3, 3);
  expect(await dots(page)).toBe(0);
  await button(page, "Let it go").click();
  await expect.poll(() => place(page)).toBeGreaterThan(0.5);
  await expect(said(page)).toContainText("It reached the bottom after 1.53 s", { timeout: 10_000 });
  expect(await place(page)).toBeCloseTo(1.8, 2);
  // One as it is let go, and one for each tenth of a second.
  expect(await dots(page)).toBe(16);
  await tool(page, "Dots").click();
  expect(await dots(page)).toBe(0);
  await button(page, "Put it back").click();
  expect(await place(page)).toBeCloseTo(0.3, 3);
});

test("pushed up it slows, turns and comes back, by the same clock as its graph", async ({
  page,
}) => {
  // With motion reduced a step at a time is all that moves it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID, "?deg=8&from=160&push=1.0");
  for (let i = 0; i < 10; i++) await button(page, "Step").click();
  expect(await time(page)).toBeCloseTo(0.5, 5);
  const up = await place(page);
  expect(up).toBeLessThan(1.3);
  for (let i = 0; i < 20; i++) await button(page, "Step").click();
  expect(await time(page)).toBeCloseTo(1.5, 5);
  expect(await place(page)).toBeGreaterThan(up + 0.2);
  await button(page, "Velocity").click();
  await expect(page.locator('[data-track="velocity"] .line')).toHaveCount(1);
});

test("the five things to find: steeper, heavier, there and back, held by friction, its μ", async ({
  page,
}) => {
  await openSim(page, ID);
  await type(page, "slope", "17");
  await expect(found(page, "steeper")).toContainText("From 8° to 17°");
  await page.waitForTimeout(500);
  await type(page, "load", "500");
  await expect(found(page, "heavier")).toContainText("It hardly changes");
  await type(page, "start", "160");
  await type(page, "push", "1.5");
  await expect(found(page, "return")).toContainText("one straight line, right through zero");
  await type(page, "push", "0");
  await type(page, "slope", "8");
  await button(page, "Felt").click();
  await expect(found(page, "stays")).toContainText("At 8° friction still matches");
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("Friction holds it", { timeout: 10_000 });
  expect(await place(page)).toBeCloseTo(1.6, 3);
  await button(page, "Wood").click();
  await type(page, "slope", "16.5");
  await expect(found(page, "grip")).toContainText("measures its μ");
});

test("each thing it can do has its button, its formulas and its forces", async ({ page }) => {
  await openSim(page, ID);
  const happens = page.locator("[data-happens]");
  const row = (id: string) => happens.locator(`[data-row="${id}"]`);
  await expect(happens).toContainText("F = 0.003 × 4.856 = 0.015 N");
  await expect(row("friction")).toContainText("up the ramp");
  await button(page, "Goes up and comes back").click();
  await expect(happens).toContainText("a = (mg sin θ + F) ÷ (m + ½w)");
  await expect(row("friction")).toContainText("down the ramp");
  await button(page, "Is held by friction").click();
  await expect(happens).toContainText("Fm = μs × N");
  await expect(row("resultant")).toContainText("0.000 N");
  await expect(button(page, "Felt")).toHaveAttribute("aria-pressed", "true");
});

test("the forces open beside the bench, and friction turns round as the trolley does", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID, "?deg=14&from=150&push=1.0&under=felt");
  await expect(page.locator(".sim-inside")).toHaveCount(0);
  await tool(page, "Forces").click();
  const view = page.locator(".tr-in > svg");
  /** Which way friction's arrow points along the page. */
  const friction = async () => {
    const d = (await view.locator('g[data-force="friction"] path').first().getAttribute("d"))!;
    const [x0, x1] = [...d.matchAll(/[ML]([\d.]+)/g)].map((m) => Number(m[1]));
    return Math.sign(x1! - x0!);
  };
  await expect(view).toHaveAttribute("data-way", "up");
  expect(await friction()).toBe(1);
  for (let i = 0; i < 12; i++) await button(page, "Step").click();
  await expect(view).toHaveAttribute("data-way", "down");
  expect(await friction()).toBe(-1);
  await tool(page, "Forces").click();
  await expect(page.locator(".sim-inside")).toHaveCount(0);
});

test("every force's name stays inside its view, up, down and still", async ({ page }) => {
  for (const q of [
    "?deg=20&under=wood&load=1000",
    "?deg=8&from=150&push=1.0",
    "?deg=20&from=170&push=2.0&under=rubber",
    "?deg=7&under=felt",
    "?deg=1",
  ]) {
    await openSim(page, ID, q);
    await tool(page, "Forces").click();
    await expect(page.locator(".tr-force-name").first()).toBeVisible();
    const out = await page.locator(".tr-in").evaluate((box) => {
      const b = box.getBoundingClientRect();
      return [...box.querySelectorAll("text")]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.left < b.left || r.right > b.right || r.top < b.top;
        })
        .map((el) => el.textContent);
    });
    expect(out, q).toEqual([]);
  }
});

test("a velocity graph is matched by setting the bench and letting it go", async ({ page }) => {
  // The first of the graphs given, 14°; motion reduced draws a whole run at once.
  await page.addInitScript(() => (Math.random = () => 0));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID, "?deg=9");
  await more(page, "puzzles");
  await page.locator('[data-start="velocity"]').click();
  const told = page.locator("[data-puzzle-said]");
  await expect(page.locator('[data-track="velocity"] [data-aim]')).toHaveCount(1);
  await expect(told).toBeEmpty();
  await button(page, "Let it go").click();
  await expect(told).toContainText("Not yet: compare the two lines. Look at how steep");
  await type(page, "slope", "14");
  await button(page, "Let it go").click();
  await expect(told).toContainText("Yes, your line lies on it.");
  await expect(told).toContainText("on a slope of 14°");
  await button(page, "Back to exploring").click();
  await expect(box(page, "slope")).toHaveValue("9.0");
  await expect(page.locator("[data-aim]")).toHaveCount(0);
});

test("the loaded trolley is guessed, and let go to show it", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="loaded"]').click();
  await button(page, "Slip down the ramp").click();
  await expect(page.locator("[data-puzzle-said]")).toContainText("The weight makes no difference");
  await expect(box(page, "load")).toHaveValue("1000");
  await expect(said(page)).toContainText("Friction holds it", { timeout: 10_000 });
});

test("too hard a push reaches the top stop, and it says what to change", async ({ page }) => {
  await openSim(page, ID, "?deg=2&from=60&push=2.0");
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("Push it less, or start it lower down", {
    timeout: 10_000,
  });
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?deg=10&from=50&load=250");
  await more(page, "readings");
  await expect(reading(page, "formula")).toHaveText("1.70 m/s²");
  await expect(reading(page, "a")).toHaveText("1.62 m/s²");
  await expect(reading(page, "slowing")).toHaveText("it is not pushed up");
  await expect(readout(page)).toHaveText("θ = 10°, a = 1.62 m/s²");
  await openSim(page, ID, "?deg=99&from=cat&push=-3&load=1e9");
  await expect(box(page, "slope")).toHaveValue("20.0");
  await expect(box(page, "start")).toHaveValue("30");
  await expect(box(page, "push")).toHaveValue("0.0");
  await expect(box(page, "load")).toHaveValue("1000");
});

test("the trolley is dragged along the ramp and moved by keys, and Enter lets it go", async ({
  page,
}) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^Trolley on a ramp\./ });
  await bench.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "start")).toHaveValue("31");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(bench).toHaveAttribute("aria-valuetext", "Starts 41 centimetres from the sensor");
  const at = (await bench.boundingBox())!;
  await page.mouse.move(at.x + at.width * 0.3, at.y + at.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width * 0.6, at.y + at.height * 0.62, { steps: 5 });
  await page.mouse.up();
  expect(Number(await box(page, "start").inputValue())).toBeGreaterThan(90);
  await bench.focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Put it back")).toBeVisible();
});

test("pulled by a hanging mass it gathers speed until that lands, and then coasts", async ({
  page,
}) => {
  await openSim(page, ID);
  await button(page, "Is pulled by a hanging mass").click();
  const hanger = page.locator('[data-draw="hanger"]');
  const thread = page.locator(".tr-thread");
  await expect(hanger).toHaveAttribute("data-up", "0.650");
  await expect(page.locator('[data-control="slope"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toContainText("= 1.17 m/s²");
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("landed after 1.06 s, with the trolley at 1.23 m/s", {
    timeout: 10_000,
  });
  await expect(hanger).toHaveAttribute("data-up", "0.000");
  await expect(thread).toHaveAttribute("data-slack", "true");
  // Back at the start of the run the thread is tight again.
  await page.locator(".sim-scrub").press("Home");
  await expect(thread).toHaveAttribute("data-slack", "false");
  await expect(hanger).toHaveAttribute("data-up", "0.650");
  // And back to the ramp, as it was.
  await button(page, "Rolls down").click();
  await expect(box(page, "slope")).toHaveValue("8.0");
  await expect(hanger).toHaveCount(0);
});

test("twice the force, more mass, and a pad that stops it: the three things to find", async ({
  page,
}) => {
  await openSim(page, ID, "?pull=100");
  await type(page, "hanging", "200");
  await expect(found(page, "force")).toContainText("From 100 g to 200 g");
  await type(page, "load", "1000");
  await expect(found(page, "mass")).toBeVisible();
  await type(page, "load", "0");
  await type(page, "hanging", "150");
  await button(page, "Felt").click();
  await expect(found(page, "stops")).toBeVisible();
  await expect(page).toHaveURL(/pull=150/);
  await more(page, "readings");
  await expect(reading(page, "total")).toContainText("0.8 kg");
});

test("the forces along the thread stay in view, and go when the mass lands", async ({ page }) => {
  await openSim(page, ID, "?pull=300");
  await tool(page, "Forces").click();
  const view = page.locator(".tr-in > svg");
  await expect(view).toHaveAttribute("data-way", "pulled");
  await expect(page.locator('.tr-force[data-force="tension"]')).toHaveCount(2);
  const inside = async () => {
    const all = (await view.boundingBox())!;
    for (const text of await view.locator("text").all()) {
      const b = (await text.boundingBox())!;
      const name = (await text.textContent())!;
      expect(b.x, name).toBeGreaterThanOrEqual(all.x - 1);
      expect(b.x + b.width, name).toBeLessThanOrEqual(all.x + all.width + 1);
    }
  };
  await inside();
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("coasted", { timeout: 10_000 });
  await expect(view).toHaveAttribute("data-way", "coasts");
  await expect(page.locator('.tr-force[data-force="tension"]')).toHaveCount(0);
  await inside();
});

test("a parcel is weighed by how it gathers speed", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="parcel"]').click();
  await expect(page.locator('.tr-parcel[data-side="front"]')).toBeVisible();
  for (const id of ["hanging", "load", "pad"])
    await expect(page.locator(`[data-control="${id}"]`)).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("landed after", { timeout: 10_000 });
  const [, t, v] = /after ([\d.]+) s, with the trolley at ([\d.]+)/.exec(
    (await said(page).textContent())!,
  )!;
  const answer = page.getByRole("textbox", { name: /Mass of the parcel/ });
  for (let i = 0; i < 3; i++) {
    await answer.fill("5");
    await answer.press("Enter");
  }
  const hint = (await page.locator("[data-puzzle-said]").textContent())!;
  const [, F, away] = /= ([\d.]+) × time.*take ([\d.]+) away/.exec(hint)!;
  await answer.fill((((Number(F) * Number(t)) / Number(v) - Number(away)) * 1000).toFixed(0));
  await answer.press("Enter");
  await expect(page.locator("[data-puzzle-said][data-right]")).toContainText("Astronauts");
});

test("pulled, with every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?pull=100");
  for (const part of ["see", "readings", "why", "walk", "puzzles"] as const) await more(page, part);
  await page.evaluate(() => window.scrollTo(0, 0));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("every part open and running, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  await button(page, "Let it go").click();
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

test("on a phone nothing runs past the side, and the graph is in view as it rolls", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await button(page, "Let it go").click();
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
  await button(page, "Let it go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.1);
  await context.setOffline(false);
});
