import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// A beam of electrons between two plates and two coils, on the shared screen (ADR 0061).
const ID = "electron-beam";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const digits = (page: Page, name: string) => page.locator(`.eb-svg [data-digits="${name}"]`);

test("the four things to find: twice the volts, a circle, a balance, and one speed only", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await type(page, "gun", "4");
  await expect(found(page, "double")).toContainText("13.9 mm became 7.0 mm");
  await type(page, "plates", "0");
  await type(page, "current", "0.12");
  await expect(found(page, "circle")).toContainText("not a parabola");
  await type(page, "gun", "2");
  await type(page, "plates", "0.75");
  await expect(found(page, "balance")).toContainText("v = E ÷ B");
  await expect(page.locator(".eb-in")).toContainText("it ends at");
  await page.waitForTimeout(600);
  await type(page, "gun", "3.5");
  await expect(found(page, "sort")).toContainText("the coils win");
});

test("each supply's dial is turned by dragging it, as far as it goes", async ({ page }) => {
  await openSim(page, ID);
  for (const [id, end] of [
    ["gun", "5.0"],
    ["plates", "2.00"],
    ["current", "0.40"],
  ] as const) {
    const dial = (await page.locator(`.eb-part[data-kind="${id}"] .eb-dial`).boundingBox())!;
    const [x, y] = [dial.x + dial.width / 2, dial.y + dial.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 900, y, { steps: 5 });
    await page.mouse.up();
    await expect(box(page, id)).toHaveValue(end);
  }
  await expect(digits(page, "gun")).toHaveText("5.0 kV");
});

test("the electrons go along the beam and can be paused; the fields are put away", async ({
  page,
}) => {
  await openSim(page, ID, "?gun=2&v=0.6&i=0.1");
  const place = () =>
    page
      .locator("[data-electron]")
      .evaluateAll((all) => all.map((c) => c.getAttribute("cx")).join());
  const first = await place();
  expect(first).not.toContain("NaN");
  await expect.poll(place).not.toBe(first);
  await button(page, "Pause").click();
  await page.waitForTimeout(150);
  const stopped = await place();
  await page.waitForTimeout(300);
  expect(await place()).toBe(stopped);
  await expect(page.locator(".eb-lines")).toHaveCount(1);
  await expect(page.locator(".eb-through")).toHaveCount(1);
  await tool(page, "Fields").click();
  await expect(page.locator(".eb-lines")).toHaveCount(0);
  await expect(page.locator(".eb-through")).toHaveCount(0);
  await button(page, "Switch both fields off").click();
  await expect(said(page)).toContainText("The beam goes straight");
  await button(page, "Switch the plates on").click();
  await expect(box(page, "plates")).toHaveValue("0.60");
});

test("the readings are the model's, and nonsense in a link is kept in range", async ({ page }) => {
  await openSim(page, ID, "?gun=2&v=0.6&i=0.1");
  await more(page, "readings");
  await expect(reading(page, "speed")).toHaveText("2.64 × 10⁷ m/s");
  await expect(reading(page, "electric")).toHaveText("11.1 kV/m");
  await expect(reading(page, "magnetic")).toHaveText("0.42 mT");
  await expect(readout(page)).toContainText("2.0 kV, 0.60 kV, 0.10 A:");
  for (const name of ["Coils", "Speed", "Plates"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph-plot .now")).toBeVisible();
  }
  await openSim(page, ID, "?gun=1e9&v=-77&i=x");
  await expect(box(page, "gun")).toHaveValue("5.0");
  await expect(box(page, "plates")).toHaveValue("-2.00");
  await expect(box(page, "current")).toHaveValue("0.00");
});

test("a gun's volts are found by balancing the pushes, and nothing says them", async ({ page }) => {
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="gun"]').click();
  await expect(box(page, "gun")).toHaveCount(0);
  await expect(digits(page, "gun")).toHaveText("? kV");
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator(".eb-in")).not.toContainText("m/s");
  await type(page, "plates", "1.65");
  await expect(page.locator(".eb-in-reads")).toContainText(/It ends at −?0\.\d mm/);
  const note = async (id: string, re: RegExp) =>
    Number(re.exec((await page.locator(`[data-control="${id}"]`).textContent())!)![1]);
  const e = await note("plates", /is ([\d.]+) kV\/m/);
  const b = await note("current", /is ([\d.]+) mT/);
  const puzzle = page.locator('[data-puzzle="gun"]');
  await puzzle.getByRole("textbox").fill(((e / b) ** 2 / 351.8).toFixed(2));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 3.80");
});

test("every part in the list has its letter on the bench", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "see");
  await page.getByText("Letters on the parts").click();
  await expect(page.locator(".eb-svg [data-tag]")).toHaveCount(6);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?gun=2&v=0.6&i=0.1");
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the screen are both in view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".eb-svg")).toBeInViewport();
  await expect(page.locator(".eb-in svg")).toBeInViewport();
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
  await type(page, "gun", "4");
  await expect(found(page, "double")).toBeVisible();
  await context.setOffline(false);
});
