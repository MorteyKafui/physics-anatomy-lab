import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import {
  box,
  found,
  more,
  onDevice,
  graphFitted,
  openSim,
  tool,
  reading,
  readout,
  said,
  type,
} from "./sims";

// Mass on a spring, and what it brings to the shared screen: a run, let go, paused, stepped and held
// again, with graphs that draw themselves as it moves (Simulation.run).
const ID = "mass-on-a-spring";
const time = async (page: Page) =>
  Number((await page.locator("[data-clock]").textContent())!.replace(" s", ""));
const go = (page: Page, name: "Let go" | "Hold it again") =>
  page.getByRole("button", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** How far across the graph the line has been drawn, and where the pen's dot is. */
const drawn = async (page: Page) =>
  Number(await page.locator("[data-track] clipPath rect").getAttribute("width"));
const dot = async (page: Page) =>
  Number(await page.locator('[data-track] .now[data-line="0"]').getAttribute("cy"));
const hanger = (page: Page) => page.locator("[data-hanger]").getAttribute("transform");

test("the graph is taken hold of: the apparatus goes to that moment, and on from there", async ({
  page,
}) => {
  await openSim(page, ID);
  const graph = page.getByRole("slider", { name: /^Moment on the graph/ });
  const at = (await graph.boundingBox())!;
  const y = at.y + at.height / 2;
  // From held, a press four fifths of the way along goes straight to 4 s of the 5.
  await page.mouse.click(at.x + at.width * 0.8, y);
  await expect.poll(() => time(page)).toBeCloseTo(4, 1);
  const far = await drawn(page);
  const low = await dot(page);
  const card = page.locator(".sim-read");
  await expect(card).toContainText("Position");
  // Its values lie inside the graph, whatever the screen.
  const [inside, plot] = [
    await card.boundingBox(),
    await page.locator(".sim-graph-plot").boundingBox(),
  ];
  expect(inside!.y).toBeGreaterThanOrEqual(plot!.y);
  expect(inside!.x + inside!.width).toBeLessThanOrEqual(plot!.x + plot!.width);
  // Dragged back, the load moves with it and the line stays drawn.
  await page.mouse.move(at.x + at.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width * 0.33, y, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => time(page)).toBeCloseTo(1.65, 1);
  expect(await drawn(page)).toBe(far);
  expect(await dot(page)).not.toBe(low);
  // By keys: a step, ten steps, and the start.
  await graph.press("Home");
  expect(await time(page)).toBe(0);
  await graph.press("Shift+ArrowRight");
  await graph.press("ArrowRight");
  expect(await time(page)).toBeCloseTo(0.22, 5);
  await expect(graph).toHaveAttribute("aria-valuetext", /^0\.22 s: Position −?[\d.]+$/);
  await button(page, "Step back").click();
  expect(await time(page)).toBeCloseTo(0.2, 5);
  await button(page, "Play").first().click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.4);
  await expect(card).toBeHidden();
});

test("energy as bars: moving, spring, height and heat, and they always add up", async ({
  page,
}) => {
  await openSim(page, ID, "?slow=near");
  await button(page, "Energy").click();
  await button(page, "Bars").click();
  const row = (i: number) => page.locator(`[data-bars="energy"] [data-line="${i}"]`);
  const value = async (i: number) =>
    Number((await row(i).locator("b").textContent())!.replace("−", "-"));
  await expect(row(4)).toContainText("Together");
  const [last, plot] = [
    await row(4).boundingBox(),
    await page.locator(".sim-graph-plot").boundingBox(),
  ];
  expect(last!.y + last!.height).toBeLessThanOrEqual(plot!.y + plot!.height);
  // Held at the bottom it is all in the spring.
  expect([await value(0), await value(2), await value(3)]).toEqual([0, 0, 0]);
  const all = await value(4);
  expect(await value(1)).toBe(all);
  for (let n = 0; n < 8; n++) await button(page, "Step").click();
  const now = await Promise.all([0, 1, 2, 3].map(value));
  for (const v of now) expect(v).toBeGreaterThan(0);
  expect(now.reduce((x, y) => x + y)).toBeCloseTo(all, 0);
  expect(await value(4)).toBe(all);
  await button(page, "Over time").click();
  await expect(page.locator('[data-track="energy"] .line')).toHaveCount(4);
});

test("two springs: end to end and side by side, worked out, and never through the stand's foot", async ({
  page,
}) => {
  await openSim(page, ID);
  const happens = page.locator(".sim-happens");
  await expect(happens).toContainText("T = 2π√(0.1 ÷ 25) = 0.397 s");
  await button(page, "Two, side by side").click();
  await expect(found(page, "second")).toHaveCount(0);
  await expect(happens).toContainText("K = 25 + 25 = 50 N/m");
  await expect(happens).toContainText("half of the load");
  await expect(page.locator("[data-spring] .ms-wire")).toHaveCount(2);
  await button(page, "One spring").click();
  await type(page, "load", "400");
  await button(page, "Two, end to end").click();
  await expect(happens).toContainText("K = 25 ÷ 2 = 12.5 N/m");
  // 400 g would pull it into the foot.
  await expect(box(page, "load")).toHaveValue("200");
  await expect(page.locator('[data-control="load"]')).toContainText("At most 200 g here");
  const base = (await page.locator('[data-disc="1"]').boundingBox())!;
  const bench = (await page.locator('[data-piece="bench"]').boundingBox())!;
  expect(base.y + base.height).toBeLessThan(bench.y + bench.height);
});

test("a magnet by a strip slows it, and the arrows and the stretch are there to see", async ({
  page,
}) => {
  await openSim(page, ID);
  const strip = page.locator('[data-piece="brake"]');
  await expect(strip).toBeHidden();
  await page
    .locator('[data-control="brake"]')
    .getByRole("button", { name: "Magnet, near" })
    .click();
  await expect(strip).toBeVisible();
  await more(page, "see");
  for (const name of [/^How far it has/, /^The two forces/, /^Its velocity/, /^Its acceleration/])
    await page.getByRole("checkbox", { name }).check();
  await expect(page.locator("[data-stretch]")).toBeVisible();
  // Held, it has no velocity; its acceleration is upward.
  await expect(page.locator('[data-force="velocity"]')).toHaveCount(0);
  await expect(page.locator('[data-force="acceleration"]')).toHaveCount(1);
  for (let n = 0; n < 4; n++) await button(page, "Step").click();
  await expect(page.locator(".ms-force")).toHaveCount(4);
  // Every letter is inside the drawing, on a phone too.
  const out = await page.locator(".ms-svg").evaluate((svg) => {
    const b = svg.getBoundingClientRect();
    return [...svg.querySelectorAll(".ms-name")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom;
      })
      .map((el) => el.textContent);
  });
  expect(out).toEqual([]);
});

test("the unmarked can is weighed by timing it, with nothing on screen that says so", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.5));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="can"]').click();
  await expect(page.locator("[data-can]")).toBeVisible();
  await expect(page.locator('[data-disc="1"]')).toBeHidden();
  await expect(page.locator('[data-control="load"]')).toHaveCount(0);
  await expect(page.locator("[data-watch]")).toHaveCount(0);
  await expect(button(page, "Energy")).toHaveCount(0);
  await expect(page.locator('[data-track="place"]')).toBeVisible();
  const card = page.locator('[data-puzzle="can"]');
  const answer = async (value: string) => {
    await card.locator("input").fill(value);
    await card.getByRole("button", { name: "Check" }).click();
  };
  await answer("100");
  await expect(card).toContainText("time ten bounces");
  // 170 g: one bounce is 0.53 s, so 25 × 0.53² ÷ 39.5 is 178 g with the spring's share.
  await answer("171");
  await expect(card.locator("[data-right]")).toContainText("170 g");
  await expect(box(page, "load")).toHaveValue("170");
  await expect(page.locator("[data-watch]")).toBeVisible();
});

test("an unnamed world is known by the stretch, not by the time", async ({ page }) => {
  await page.addInitScript(() => (Math.random = () => 0.5));
  await openSim(page, ID);
  const at = await page.locator("[data-watch]").textContent();
  await more(page, "puzzles");
  await page.locator('[data-start="world"]').click();
  await expect(page.locator('[data-control="place"]')).toHaveCount(0);
  await expect(page.locator("[data-watch]")).toHaveText(at!);
  const card = page.locator('[data-puzzle="world"]');
  await card.locator("input").fill("8.9");
  await card.getByRole("button", { name: "Check" }).click();
  await expect(card.locator("[data-right]")).toContainText("This is Venus");
});

test("a stopwatch times the bounce by hand, in the apparatus's own time", async ({ page }) => {
  await openSim(page, ID);
  await tool(page, "Stopwatch").click();
  const watch = page.getByRole("group", { name: "Stopwatch" });
  const reads = async () =>
    Number((await watch.locator("[data-stopwatch]").textContent())!.replace(" s", ""));
  await watch.getByRole("button", { name: "Start" }).click();
  // Nothing has been let go, so no time passes.
  expect(await reads()).toBe(0);
  for (let n = 0; n < 5; n++) await button(page, "Step").click();
  expect(await reads()).toBeCloseTo(0.1, 5);
  // Looking back is not time.
  await button(page, "Step back").click();
  expect(await reads()).toBeCloseTo(0.1, 5);
  await watch.getByRole("button", { name: "Stop" }).click();
  await button(page, "Step").click();
  expect(await reads()).toBeCloseTo(0.1, 5);
  await watch.getByRole("button", { name: "Zero" }).click();
  expect(await reads()).toBe(0);
});

test("let go, the load moves and the graph draws with it, until it is paused", async ({ page }) => {
  await openSim(page, ID);
  expect(await time(page)).toBe(0);
  expect(await drawn(page)).toBe(0);
  const held = await hanger(page);
  await go(page, "Let go").click();
  await expect(said(page)).toContainText("The graph draws the bounce");
  await expect.poll(() => drawn(page)).toBeGreaterThan(40);
  await button(page, "Pause").click();
  const [t, at, where] = [await time(page), await drawn(page), await hanger(page)];
  expect(t).toBeGreaterThan(0);
  expect(where).not.toBe(held);
  await page.waitForTimeout(300);
  expect([await time(page), await drawn(page), await hanger(page)]).toEqual([t, at, where]);
  // On from where it was, then held again: back to the start.
  await button(page, "Play").click();
  await expect.poll(() => time(page)).toBeGreaterThan(t);
  await go(page, "Hold it again").click();
  await expect(go(page, "Let go")).toBeVisible();
  expect(await time(page)).toBe(0);
  expect(await hanger(page)).toBe(held);
});

test("Step moves it on by 0.02 s, and the graph and the load show that moment", async ({
  page,
}) => {
  await openSim(page, ID);
  await graphFitted(page);
  const start = await dot(page);
  await button(page, "Step").click();
  expect(await time(page)).toBe(0.02);
  // T is 0.411 s, so ten steps in all is within a hundredth of half a bounce: at the top.
  for (let i = 0; i < 9; i++) await button(page, "Step").click();
  expect(await time(page)).toBe(0.2);
  const plot = (await page.locator("[data-track] .axis").first().boundingBox())!;
  // From 3 cm under rest to 3 cm above it, on an axis 12 cm tall.
  expect((start - (await dot(page))) / plot.height).toBeCloseTo(0.5, 1);
});

test("changing anything takes hold of it again", async ({ page }) => {
  await openSim(page, ID);
  await go(page, "Let go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.1);
  await type(page, "load", "200");
  await expect(go(page, "Let go")).toBeVisible();
  expect(await time(page)).toBe(0);
});

for (const link of ["", "?m=100&k=25&a=3.0&at=earth"])
  test(`let go the moment the page appears${link && ", from a link"}, it goes`, async ({
    page,
  }) => {
    // Opening the page held the load again just after, so a quick press was lost.
    await page.addInitScript(() => {
      const seen = new MutationObserver(() => {
        if (!document.querySelector(".ms-wire")) return;
        const press = [...document.querySelectorAll("button")].find(
          (b) => b.textContent === "Let go" && b.offsetParent,
        );
        if (!press) return;
        seen.disconnect();
        press.click();
      });
      seen.observe(document, { childList: true, subtree: true });
    });
    await openSim(page, ID, link);
    await expect.poll(() => time(page)).toBeGreaterThan(0.1);
  });

test("slower time runs slower, and the paper moves on when the pen reaches its edge", async ({
  page,
}) => {
  await openSim(page, ID);
  await button(page, "10× slower").click();
  await go(page, "Let go").click();
  await page.waitForTimeout(1500);
  expect(await time(page)).toBeLessThan(0.5);
  await button(page, "Real time").click();
  const label = page.locator("[data-track] text").filter({ hasText: /^10$/ });
  await expect(label).toHaveCount(1, { timeout: 15_000 });
  // The page turns at 5 s. As it runs, the clock beside it may be up to a tenth of a second behind.
  expect(await time(page)).toBeGreaterThanOrEqual(4.8);
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(5);
});

test("a recorded run stays behind the next; the energy has four lines", async ({ page }) => {
  await openSim(page, ID);
  await button(page, "Record this").click();
  await type(page, "load", "300");
  await expect(page.locator("[data-track] .was")).toHaveCount(1);
  await button(page, "Energy").click();
  await expect(page.locator('[data-track="energy"] .line')).toHaveCount(4);
  await button(page, "Clear the points").click();
  await expect(page.locator("[data-track] .was")).toHaveCount(0);
  // The graphs that are not against time are still there.
  await button(page, "T² and load").click();
  await expect(page.locator("[data-track]")).toHaveCount(0);
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
});

test("the four things to find: load, pull, the Moon, another spring", async ({ page }) => {
  await openSim(page, ID);
  await type(page, "load", "400");
  await expect(found(page, "slower")).toContainText("From 100 g to 400 g");
  await type(page, "pull", "5");
  await expect(page.locator('[data-prompt="pull"][data-found]')).toHaveCount(0);
  await type(page, "pull", "2");
  await page.waitForTimeout(500);
  await type(page, "pull", "4");
  await expect(found(page, "pull")).toContainText("No: still 0.80 s");
  await page.locator('[data-control="place"]').getByRole("button", { name: "Moon" }).click();
  await expect(found(page, "away")).toContainText("cm higher");
  await type(page, "load", "250");
  await page.waitForTimeout(500);
  await page.locator('[data-control="spring"]').getByRole("button", { name: "Stiff" }).click();
  await type(page, "load", "400");
  await expect(found(page, "match")).toContainText("Only m ÷ k matters");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?m=200&k=40&a=4.0&at=mars");
  await more(page, "readings");
  await expect(reading(page, "light")).toHaveText("0.444 s");
  await expect(reading(page, "stretch")).toHaveText("1.9 cm");
  await expect(reading(page, "weight")).toHaveText("0.74 N");
  await expect(readout(page)).toHaveText("m = 200 g, T = 0.45 s");
  await openSim(page, ID, "?m=9999&k=7&a=-3&at=venus");
  await expect(box(page, "load")).toHaveValue("400");
  await expect(box(page, "pull")).toHaveValue("0.5");
  await expect(reading(page, "period")).toHaveCount(0);
});

test("dragged down and let go it bounces; the keys do the same", async ({ page }) => {
  await openSim(page, ID);
  const stand = page.getByRole("slider", { name: /^Mass on a spring\./ });
  const at = (await stand.boundingBox())!;
  const [x, y] = [at.x + at.width / 2, at.y + at.height * 0.4];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 30, { steps: 5 });
  await expect(box(page, "pull")).toHaveValue("5.0");
  expect(await time(page)).toBe(0);
  await page.mouse.up();
  await expect.poll(() => time(page)).toBeGreaterThan(0.05);
  await stand.focus();
  await page.keyboard.press("Enter");
  await expect(go(page, "Let go")).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await expect(box(page, "pull")).toHaveValue("4.5");
  await page.keyboard.press("Enter");
  await expect(go(page, "Hold it again")).toBeVisible();
});

test("with reduced motion the whole graph is drawn at once, and nothing moves", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  await go(page, "Let go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(4.9);
  const [t, where] = [await time(page), await hanger(page)];
  await page.waitForTimeout(300);
  expect([await time(page), await hanger(page)]).toEqual([t, where]);
});

test("every part open and running, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  await go(page, "Let go").click();
  await page.waitForTimeout(400);
  await button(page, "Pause").click();
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the graph is seen drawing under the apparatus", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await go(page, "Let go").click();
  await expect.poll(() => drawn(page)).toBeGreaterThan(5);
  await expect(page.locator("[data-hanger]")).toBeInViewport();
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
  await go(page, "Let go").click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.1);
  await context.setOffline(false);
});
