import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The capacitor: two plates, and one that charges and empties, on the shared screen (ADR 0061).
const ID = "capacitor";
const CHARGING = "?look=charging&way=charge&r=10&c=100&e=10";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const digits = (page: Page, which: string) => page.locator(`.cp-svg [data-digits="${which}"]`);
const now = (page: Page, which: string) => page.locator(`.cp-in [data-now="${which}"]`);
const watch = (page: Page) => page.locator("[data-watch] > span");
/** The run's button: on a phone it is on the stage, elsewhere in the panel. */
const turn = (page: Page) =>
  page.getByRole("button", { name: "Turn the switch", exact: true }).filter({ visible: true });
const marks = (page: Page) => page.locator(".cp-in .cp-mark[data-plus]").count();

test("two plates: closer holds more, pulled apart alone the volts climb, and a slab", async ({
  page,
}) => {
  await openSim(page, ID);
  await expect(digits(page, "supply")).toHaveText("200 V");
  const few = await marks(page);
  await type(page, "gap", "4");
  await expect(found(page, "closer")).toContainText("Almost twice as much");
  expect(await marks(page)).toBeGreaterThan(few);

  await button(page, "Open the switch").click();
  await expect(said(page)).toContainText("Their charge has nowhere to go");
  await type(page, "gap", "20");
  await expect(found(page, "pull")).toContainText("They climbed from 200 V");
  const high = parseFloat((await digits(page, "volts").textContent())!);
  expect(high).toBeGreaterThan(500);
  await button(page, "Glass").click();
  await expect(found(page, "slab")).toContainText("though no charge has left");
  expect(parseFloat((await digits(page, "volts").textContent())!)).toBeLessThan(high / 3);
  // The supply does nothing until the switch is closed again.
  await type(page, "volts", "500");
  await expect(digits(page, "volts")).not.toHaveText("500 V");
  await button(page, "Close the switch").click();
  await expect(digits(page, "volts")).toHaveText("500 V");
});

test("the plate is dragged and the switch pressed on the bench itself", async ({ page }) => {
  await openSim(page, ID);
  const disc = (await page.locator('.cp-disc[data-disc="metal"]').first().boundingBox())!;
  const [x, y] = [disc.x + disc.width * 0.75, disc.y + disc.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 25, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Number(await box(page, "gap").inputValue())).toBeGreaterThan(12);
  const lever = (await page.locator('.cp-svg [data-kind="switch"]').last().boundingBox())!;
  await page.mouse.click(lever.x + lever.width / 2, lever.y + lever.height / 2);
  await expect(button(page, "Close the switch")).toBeVisible();
});

test("a capacitor fills quickly and then slowly, stops by itself, and empties back the way it came", async ({
  page,
}) => {
  await openSim(page, ID, CHARGING);
  await expect(watch(page)).toHaveText("1.00");
  await expect(digits(page, "volts")).toHaveText("0.00 V");
  await expect(page.locator('.cp-svg [data-way="off"]')).toBeVisible();
  await turn(page).click();
  await expect(page.locator('.cp-svg [data-way="charge"]')).toBeVisible();
  // After five time constants, 5 s, it is as good as full.
  await expect(said(page)).toContainText("99% full", { timeout: 15_000 });
  await expect(digits(page, "volts")).toHaveText("9.93 V");
  await expect(now(page, "capacitor")).toHaveText("9.93 V");
  await expect(page.locator(".cp-in [data-mark]:visible")).toHaveCount(8);

  await button(page, "Empty it").click();
  await expect(found(page, "slower")).toHaveCount(0);
  await expect(digits(page, "volts")).toHaveText("10.00 V");
  await turn(page).click();
  await expect(said(page)).toContainText("less than 1% is left", { timeout: 15_000 });
  await expect(digits(page, "volts")).toHaveText("0.07 V");
});

test("paused and stepped, every meter and the graph are at one moment", async ({ page }) => {
  await openSim(page, ID, "?look=charging&way=charge&r=10&c=1000&e=10");
  await page
    .getByRole("button", { name: /Step on|Step forward|Step/ })
    .last()
    .click();
  const clock = page.locator("[data-clock]");
  await expect(clock).toHaveText("0.10 s");
  // 10 V through 10 kΩ, a hundredth of a time constant in.
  await expect(digits(page, "amps")).toHaveText("990 µA");
  await expect(now(page, "current")).toHaveText("990 µA");
  await expect(digits(page, "volts")).toHaveText("0.10 V");
  await expect(now(page, "resistor")).toHaveText("9.90 V");
});

test("the three things to find about charging: slower, a twin, and the way back", async ({
  page,
}) => {
  await openSim(page, ID, CHARGING);
  await type(page, "ohms", "20");
  await expect(found(page, "slower")).toContainText("from 1.00 s to 2.00 s");
  await type(page, "ohms", "5");
  await type(page, "farads", "400");
  await expect(found(page, "twin")).toContainText("Only R times C matters");
  await button(page, "Empty it").click();
  await expect(found(page, "empty")).toContainText("Back the way it came");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?look=plates&d=4&a=20&in=air&v=300");
  await more(page, "readings");
  await expect(reading(page, "formula")).toHaveText("69.5 pF");
  await expect(reading(page, "volts")).toHaveText("300 V");
  await expect(reading(page, "field")).toHaveText("75.0 kV/m");
  await expect(readout(page)).toHaveText(/^4 mm: 7\d\.\d pF, 300 V$/);
  await openSim(page, ID, "?look=cat&d=-4&a=1e9&in=jam&v=x&q=z");
  await expect(box(page, "gap")).toHaveValue("2.0");
  await expect(box(page, "across")).toHaveValue("24");
  await expect(button(page, "Air")).toHaveAttribute("aria-pressed", "true");
});

test("a can with no value is found from the time to 63%, and nothing says it", async ({ page }) => {
  await page.addInitScript(() => (Math.random = () => 0));
  await openSim(page, ID, CHARGING);
  await more(page, "puzzles");
  await page.locator('[data-start="unmarked"]').click();
  await expect(box(page, "farads")).toHaveCount(0);
  await expect(watch(page)).toHaveCount(0);
  await expect(page.locator(".cp-in")).not.toContainText("220");
  await expect(page.locator(".cp-in svg")).not.toHaveAttribute("aria-label", /220/);
  const step = page.getByRole("button", { name: /Step/ }).last();
  for (let i = 0; i < 22; i++) await step.click();
  await expect(digits(page, "volts")).toHaveText("6.32 V");
  const seconds = parseFloat((await page.locator("[data-clock]").textContent())!);
  const puzzle = page.locator('[data-puzzle="unmarked"]');
  await puzzle.getByRole("textbox").fill(String(Math.round(seconds * 100)));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 220 µF.");
});

test("every part open, neither kind has serious accessibility issues", async ({ page }) => {
  test.setTimeout(60_000);
  for (const query of ["", CHARGING]) {
    await openSim(page, ID, query);
    for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
    ).toEqual([]);
  }
});

test("on a phone the bench and what is inside are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  for (const query of ["", CHARGING]) {
    await openSim(page, ID, query);
    await expect(page.locator(".cp-svg")).toBeInViewport();
    await expect(page.locator(".cp-in svg")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
  }
});

test("after one visit it works with no connection", async ({ page, context }) => {
  test.setTimeout(90_000);
  await openSim(page, ID);
  await onDevice(page, ID);
  await context.setOffline(true);
  await page.reload();
  await type(page, "gap", "4");
  await expect(found(page, "closer")).toBeVisible();
  await tool(page, "Field").click();
  await expect(page.locator(".cp-line")).toHaveCount(0);
  await context.setOffline(false);
});
