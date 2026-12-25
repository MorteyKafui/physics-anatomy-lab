import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Gas in a syringe, on the shared simulation screen (ADRs 0049, 0061 and 0065).
const ID = "gas-syringe";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const needle = (page: Page) => page.locator("[data-kpa]");
const dots = (page: Page) => page.locator(".gs-dots").getAttribute("d");

test("the four things to find: Boyle, hotter, spread at one pressure, half the air", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(page.locator("[data-watch]")).toContainText("101");
  await type(page, "volume", "25");
  await expect(found(page, "double")).toContainText("Boyle's law");
  await expect(needle(page)).toHaveAttribute("data-kpa", "203");

  await type(page, "celsius", "60");
  await expect(found(page, "heat")).toContainText("From 203 to 230 kPa");
  await expect(page.locator('[data-digits="heater"]')).toHaveText("60 °C");

  await type(page, "volume", "28.5");
  await expect(found(page, "same")).toContainText("Charles's law");

  await type(page, "air", "25");
  await expect(found(page, "less")).toContainText("from 202 to 101 kPa");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?v=40&c=80&air=50");
  await more(page, "readings");
  await expect(reading(page, "pressure")).toHaveText("152.6 kPa");
  await expect(reading(page, "kelvin")).toHaveText("353 K");
  await expect(reading(page, "molecules")).toHaveText("1.25 × 10²¹");
  await expect(readout(page)).toHaveText("40.0 ml, 80 °C, 153 kPa");
  await openSim(page, ID, "?v=999&c=cat&air=-4");
  await expect(box(page, "volume")).toHaveValue("60.0");
  await expect(box(page, "celsius")).toHaveValue("20");
  await expect(box(page, "air")).toHaveValue("10");
});

test("the plunger is dragged and moved by keys, and the tap lets the pressure go", async ({
  page,
}) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^Gas in a syringe\./ });
  await bench.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(box(page, "volume")).toHaveValue("49.5");
  await page.keyboard.press("Home");
  await expect(bench).toHaveAttribute("aria-valuetext", "20.0 millilitres, 253 kilopascals");
  await page.keyboard.press("Space");
  await expect(said(page)).toContainText("Gas went out");
  await expect(box(page, "air")).toHaveValue("20");
  await expect(needle(page)).toHaveAttribute("data-kpa", "101");

  const at = (await bench.boundingBox())!;
  await page.mouse.move(at.x + at.width * 0.6, at.y + at.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width * 0.75, at.y + at.height * 0.35, { steps: 4 });
  await page.mouse.up();
  expect(Number(await box(page, "volume").inputValue())).toBeGreaterThan(35);
  await button(page, "Open the tap").click();
  await expect(said(page)).toContainText("Gas came in");
});

test("the molecules move until they are paused, one dot for each 10¹⁹", async ({ page }) => {
  await openSim(page, ID);
  await expect(page.locator(".gs-in")).toHaveAttribute("data-dots", "125");
  // Drawn with the first frame, a moment after they are counted out.
  await expect.poll(() => dots(page)).toBeTruthy();
  const first = await dots(page);
  expect(first!.split("M").length - 1).toBe(125);
  await expect.poll(() => dots(page)).not.toBe(first);
  await expect.poll(() => page.locator(".gs-hits").getAttribute("d")).toContain("h");
  await button(page, "Pause").click();
  const held = await dots(page);
  await page.waitForTimeout(300);
  expect(await dots(page)).toBe(held);
  await tool(page, "Blows on the plunger").click();
  await expect(page.locator(".gs-hits")).toHaveAttribute("d", "");
});

test("the blows are counted for a time chosen, and in half the space there are about twice", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  const counter = page.locator(".gs-count");
  const count = async () => {
    await counter.getByRole("button", { name: "5 s", exact: true }).click();
    await expect(counter.locator("[data-counting]")).toContainText("so far");
    await expect(counter.locator("[data-counted]")).toBeVisible({ timeout: 15_000 });
    await expect(counter.locator("[data-counted]")).toContainText("blows in 5 s");
    return Number(await counter.locator("[data-counted]").getAttribute("data-counted"));
  };
  const usual = await count();
  // It keeps clear of the graph of speeds under it, on a phone too.
  const [foot, title] = await Promise.all([
    counter.boundingBox(),
    page.locator("[data-speeds] text").first().boundingBox(),
  ]);
  expect(foot!.y + foot!.height).toBeLessThanOrEqual(title!.y + 1);
  await type(page, "volume", "25");
  const squeezed = await count();
  expect(usual).toBeGreaterThan(20);
  // Blows come by chance, so not exactly twice.
  expect(squeezed / usual).toBeGreaterThan(1.4);
  expect(squeezed / usual).toBeLessThan(2.8);
  await expect(counter).toContainText(`before: ${usual} in 5 s`);
  await tool(page, "Blows on the plunger").click();
  await expect(counter).toHaveCount(0);
});

test("with the pressure kept the plunger slides by itself, and the laws are worked out", async ({
  page,
}) => {
  await openSim(page, ID);
  const cases = page.getByRole("group", { name: "What to keep the same" });
  const lit = cases.locator('[aria-pressed="true"]');
  const happens = page.locator(".sim-happens");
  await expect(lit).toHaveText("The temperature");
  await type(page, "volume", "25");
  await expect(happens).toContainText("p₂ = 101.3 × 50 ÷ 25".replace("₂", "2"));
  await cases.getByRole("button", { name: "The pressure" }).click();
  await type(page, "celsius", "60");
  await expect(box(page, "volume")).toHaveValue("28.4");
  await expect(needle(page)).toHaveAttribute("data-kpa", "203");
  await expect(happens).toContainText("25 × 333 ÷ 293 = 28.4 ml");
  await expect(happens).toContainText("25.0 → 28.4 ml");
  await button(page, "Expansion").click();
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  // Pushing the plunger stops keeping it.
  await type(page, "volume", "40");
  await expect(lit).toHaveText("Nothing");
  // From 50 ml it reaches its end before the water boils.
  await type(page, "celsius", "20");
  await type(page, "volume", "50");
  await cases.getByRole("button", { name: "The pressure" }).click();
  await type(page, "celsius", "90");
  await expect(page.locator('[data-control="celsius"]')).toContainText("as far out as it goes");
});

test("absolute zero is worked out from two readings, with nothing on screen that says it", async ({
  page,
}) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="zero"]').click();
  await expect(page.locator('[data-control="celsius"]')).toContainText("An ordinary thermometer");
  await expect(page.locator(".sim-graph svg")).toHaveCount(0);
  const gauge = async (c: string, kpa: string) => {
    await type(page, "celsius", c);
    await expect(page.locator("[data-watch]")).toContainText(kpa);
    return Number.parseFloat((await page.locator("[data-watch]").textContent())!);
  };
  const [cold, hot] = [await gauge("0", "189"), await gauge("90", "251")];
  const card = page.locator('[data-puzzle="zero"]');
  const answer = async (value: string) => {
    await card.locator("input").fill(value);
    await card.getByRole("button", { name: "Check" }).click();
  };
  await answer("-100");
  await expect(card).toContainText("Read the pressure at 0 °C");
  await answer((-cold / ((hot - cold) / 90)).toFixed(0));
  await expect(card.locator("[data-right]")).toContainText("absolute zero");
});

test("helium and carbon dioxide leave the gauge alone, and change how fast the molecules go", async ({
  page,
}) => {
  await openSim(page, ID);
  const inside = page.locator(".gs-in");
  const watch = page.locator("[data-watch]");
  await expect(inside).toContainText("Inside the syringe: Air");
  await expect(inside).toContainText("average 463 m/s");
  await expect(page.locator("[data-as-air]")).toHaveCount(0);
  const gauge = await watch.textContent();
  await button(page, "Helium").click();
  await expect(inside).toContainText("Inside the syringe: Helium");
  await expect(inside).toContainText("average 1245 m/s");
  await expect(page.locator("[data-as-air]")).toBeVisible();
  expect(await watch.textContent()).toBe(gauge);
  await expect(inside).toHaveAttribute("data-dots", "125");
  await button(page, "Carbon dioxide").click();
  await expect(inside).toContainText("average 376 m/s");
  await expect(page).toHaveURL(/gas=co2/);
  expect(await watch.textContent()).toBe(gauge);
});

test("a gas with no label is found from how fast its molecules go", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="which"]').click();
  const inside = page.locator(".gs-in");
  await expect(page.locator('[data-control="gas"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(inside).not.toContainText(/Helium|Neon|Oxygen|Argon|Carbon/);
  const v = Number(/average (\d+) m/.exec((await inside.textContent())!)![1]);
  const answer = page.getByRole("textbox", { name: /Mass of a mole/ });
  await answer.fill((((8 * 8.314 * 293) / (3.142 * v * v)) * 1000).toFixed(0));
  await answer.press("Enter");
  await expect(page.locator("[data-puzzle-said][data-right]")).toContainText(
    /This is (Helium|Neon|Oxygen|Argon|Carbon dioxide)/,
  );
});

test("with motion reduced the molecules are drawn still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  await expect.poll(() => dots(page)).toContain("h0");
  const held = await dots(page);
  await page.waitForTimeout(300);
  expect(await dots(page)).toBe(held);
});

test("each graph has the syringe on it, and temperature runs down to absolute zero", async ({
  page,
}) => {
  await openSim(page, ID);
  for (const name of ["1/volume", "Temperature"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  }
  await expect(page.locator(".sim-graph svg")).toContainText("-300");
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

test("on a phone the bench and the molecules are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".gs-svg")).toBeInViewport();
  await expect(page.getByText("Inside the syringe")).toBeInViewport();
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
  await type(page, "volume", "25");
  await expect(found(page, "double")).toBeVisible();
  await context.setOffline(false);
});
