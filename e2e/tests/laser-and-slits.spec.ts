import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The laser and slits, on the shared simulation screen (ADRs 0049, 0061 and 0065).
const ID = "laser-and-slits";
const figure = "[data-light] image";

test("the five things to find: dark, bright, wider, one slit, five", async ({ page }) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(page.locator("[data-watch]")).toContainText("100");

  await type(page, "probe", "1");
  await expect(found(page, "dark")).toContainText("0.5 wavelengths further");
  await expect(page.locator("[data-watch]")).toContainText("0");
  await type(page, "probe", "2");
  await expect(found(page, "bright")).toContainText("1 whole wavelength");
  await type(page, "distance", "85");
  await expect(found(page, "wider")).toContainText("From 1.95 mm to 2.76 mm");
  await page.locator('[data-control="count"]').getByRole("button", { name: "One" }).click();
  await expect(found(page, "one")).toContainText("They are gone");
  await page.locator('[data-control="count"]').getByRole("button", { name: "Five" }).click();
  await expect(found(page, "five")).toContainText("thin and sharp");
});

test("the readings are the model's", async ({ page }) => {
  await openSim(page, ID, "?nm=532&n=2&d=0.10&cm=80&y=2.1");
  await more(page, "readings");
  // λD/d = 532 nm × 0.80 m ÷ 0.10 mm.
  await expect(reading(page, "fringe")).toHaveText("4.26 mm");
  await expect(reading(page, "envelope")).toHaveText("10.6 mm");
  await expect(reading(page, "step")).toHaveText("The waves arrive half a wave out, and cancel");
  await expect(readout(page)).toHaveText(/^y = 2\.1 mm, 0% as bright/);
});

test("the meter moves by hand and by keys on the magnified screen", async ({ page }) => {
  await openSim(page, ID);
  const meter = page.getByRole("slider", { name: "Light meter's place on the screen" });
  await meter.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "probe")).toHaveValue("0.1");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(box(page, "probe")).toHaveValue("-0.9");
  await page.keyboard.press("End");
  await expect(meter).toHaveAttribute("aria-valuetext", /^15\.0 millimetres from the middle/);
  await page.keyboard.press("Home");
  await expect(box(page, "probe")).toHaveValue("-15.0");
  // Pressed in the middle of the stripes, it goes there.
  const view = (await page.locator(".ls-in").boundingBox())!;
  await page.mouse.click(view.x + view.width / 2, view.y + 80);
  await expect
    .poll(async () => Math.abs(Number(await box(page, "probe").inputValue())))
    .toBeLessThan(0.3);
});

test("the screen slides along the bench, dragged or by the arrow keys", async ({ page }) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^The laser and slits\./ });
  await bench.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "distance")).toHaveValue("61");
  await page.keyboard.press("End");
  await expect(bench).toHaveAttribute("aria-valuetext", "Screen 85 centimetres from the slits");
  const at = (await bench.boundingBox())!;
  await page.mouse.move(at.x + at.width * 0.7, at.y + at.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width * 0.55, at.y + at.height * 0.6, { steps: 4 });
  await page.mouse.up();
  expect(Number(await box(page, "distance").inputValue())).toBeLessThan(80);
});

test("the laser switches off and on, and the screen goes dark with it", async ({ page }) => {
  await openSim(page, ID);
  await expect(page.locator(figure)).toHaveCount(1);
  await page.getByRole("button", { name: "Laser on or off" }).click();
  await expect(said(page)).toHaveText("The laser is off, and the screen is dark.");
  await expect(page.locator(figure)).toHaveCount(0);
  await expect(readout(page)).toHaveText("The laser is off");
  await page.getByRole("button", { name: "Laser on or off" }).click();
  await expect(page.locator(figure)).toHaveCount(1);
  await page.getByRole("button", { name: "Listen to the light" }).click();
  await expect(said(page)).toContainText("100% here");
});

test("Waves meeting shows the light arriving, moving until it is paused", async ({ page }) => {
  await openSim(page, ID, "?y=1");
  await tool(page, "Waves meeting").click();
  await expect(page.locator("[data-path]")).toContainText("0.51 wavelengths longer");
  const wave = page.locator('[data-row="0"] path');
  const first = await wave.getAttribute("d");
  await expect.poll(() => wave.getAttribute("d")).not.toBe(first);
  await page.getByRole("button", { name: "Pause" }).click();
  const stopped = await wave.getAttribute("d");
  await page.waitForTimeout(300);
  expect(await wave.getAttribute("d")).toBe(stopped);
  // Light is always slowed: there is no real time to choose, and the screen says how much.
  await expect(page.getByText("Drawn 10¹⁵ times slower")).toBeVisible();
  await expect(page.getByRole("button", { name: "Real time" })).toHaveCount(0);
  // One slit has no other light to meet.
  await page.locator('[data-control="count"]').getByRole("button", { name: "One" }).click();
  await expect(page.locator("[data-path]")).toHaveText("One slit: no other light to meet");
  await expect(page.locator("[data-row]")).toHaveCount(1);
});

test("a share link opens on its set-up; nonsense in it is refused", async ({ page }) => {
  await openSim(page, ID, "?nm=450&n=3&d=0.15&cm=70&y=-2.0&on=1");
  await expect(box(page, "wavelength")).toHaveValue("450");
  await expect(box(page, "spacing")).toHaveValue("0.15");
  await openSim(page, ID, "?nm=9999&n=4&d=cat&cm=-5");
  await expect(box(page, "wavelength")).toHaveValue("700");
  await expect(box(page, "spacing")).toHaveValue("0.20");
  await expect(box(page, "distance")).toHaveValue("40");
});

test("every tool out and every part open, it has no serious accessibility issues", async ({
  page,
}) => {
  await openSim(page, ID);
  await tool(page, "Waves meeting").click();
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("with reduced motion the waves are drawn still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  await tool(page, "Waves meeting").click();
  const wave = page.locator('[data-row="0"] path');
  await expect(wave).toHaveAttribute("d", /^M/);
  const drawn = await wave.getAttribute("d");
  await page.waitForTimeout(300);
  expect(await wave.getAttribute("d")).toBe(drawn);
});

test("on a phone nothing runs past the side of the screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await tool(page, "Waves meeting").click();
  const view = (await page.locator(".ls-in").boundingBox())!;
  for (const text of await page.locator(".ls-in text").all()) {
    const at = (await text.boundingBox())!;
    expect(at.x + at.width, (await text.textContent()) ?? "").toBeLessThanOrEqual(
      view.x + view.width + 6,
    );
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
  await type(page, "probe", "1");
  await expect(found(page, "dark")).toBeVisible();
  await context.setOffline(false);
});
