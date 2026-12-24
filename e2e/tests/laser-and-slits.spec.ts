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
  const wave = page.locator('.ls-in [data-row="0"] .ls-in-wave');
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
  await expect(page.locator(".ls-in [data-row]")).toHaveCount(1);
});

test("Two paths marks the extra piece, and takes the place of Waves meeting", async ({ page }) => {
  await openSim(page, ID, "?y=1");
  await tool(page, "Waves meeting").click();
  await expect(page.locator(".ls-in [data-row]")).toHaveCount(3);
  await tool(page, "Two paths").click();
  await expect(tool(page, "Waves meeting")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".ls-in [data-row]")).toHaveCount(0);
  await expect(page.locator("[data-path]")).toContainText("0.51");
  await expect(page.locator("[data-path]")).toContainText("333 nm");
  await expect(page.locator(".ls-in-extra")).toHaveCount(1);
  await expect(page.locator(".ls-way")).toHaveCount(1);
  // In the middle neither is longer.
  await type(page, "probe", "0");
  await expect(page.locator(".ls-in-extra")).toHaveCount(0);
  await tool(page, "Two paths").click();
  await expect(page.locator("[data-paths]")).toHaveCount(0);
});

test("stripes are gone to by number once they have been found, with their sums", async ({
  page,
}) => {
  await openSim(page, ID);
  const cases = page.locator('[data-control="cases"]');
  await expect(cases).toHaveCount(0);
  await type(page, "probe", "1");
  await expect(found(page, "dark")).toBeVisible();
  await expect(cases.getByRole("button", { name: "1st dark" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(cases.getByRole("button", { name: "1st bright" })).toHaveCount(0);
  await cases.getByRole("button", { name: "2nd dark" }).click();
  await expect(box(page, "probe")).toHaveValue("2.9");
  const happens = page.locator("[data-happens]");
  await expect(happens).toContainText("A dark stripe");
  await expect(happens).toContainText("Δy = 0.00065 × 600 ÷ 0.2 = 1.95 mm");
  await type(page, "probe", "2");
  await expect(found(page, "bright")).toBeVisible();
  await cases.getByRole("button", { name: "2nd bright" }).click();
  await expect(happens).toContainText("Bright stripe, n = 2");
  // Slits half as wide as they are far apart send no light to the second.
  await type(page, "spacing", "0.1");
  await type(page, "width", "0.05");
  await expect(cases).toContainText("Bright stripe 2 is missing");
});

test("a grating has its own wide screen, spots and things to find", async ({ page }) => {
  await openSim(page, ID);
  await page.getByRole("button", { name: "Grating", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "How can fine lines sort colours?" }),
  ).toBeVisible();
  await expect(page.locator('[data-screen][data-up="wide"]')).toHaveCount(1);
  await type(page, "probe", "39");
  await expect(found(page, "first")).toContainText("39 mm out");
  await page.getByRole("button", { name: "300", exact: true }).click();
  await expect(found(page, "finer")).toContainText("Out from 3.9 cm to 11.9 cm");
  await page.getByRole("button", { name: "532", exact: true }).click();
  await expect(found(page, "colours")).toContainText("moved in from 11.9 cm to 9.7 cm");
  await page.locator('[data-control="cases"]').getByRole("button", { name: "1st spot" }).click();
  await expect(box(page, "probe")).toHaveValue("97");
  await expect(page.locator("[data-happens]")).toContainText("y = 600 × 0.1596 ÷");
  await expect(page).toHaveURL(/s=grating&l=300&y=97/);
  // The slits are as they were left, and their narrow screen is back.
  await page.getByRole("button", { name: "Slits", exact: true }).click();
  await expect(page.locator('[data-screen][data-up="narrow"]')).toHaveCount(1);
  await expect(box(page, "probe")).toHaveValue("0.0");
  await expect(page.locator(figure)).toHaveCount(1);
});

test("a hidden laser is grey, and nothing on the screen says its wavelength", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="colour"]').click();
  for (const away of ["wavelength", "slide", "cases"])
    await expect(page.locator(`[data-control="${away}"]`)).toHaveCount(0);
  for (const name of ["Waves meeting", "Two paths"]) await expect(tool(page, name)).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Stripe to stripe" })).toHaveCount(0);
  const ink = await page
    .locator(".ls-in")
    .evaluate((el) => el.style.getPropertyValue("--ls-light"));
  const [r, g, b] = /(\d+) (\d+) (\d+)/.exec(ink)!.slice(1);
  expect(new Set([r, g, b]).size).toBe(1);
  const answer = page.getByRole("textbox", { name: /Laser's wavelength/ });
  await answer.fill("1500");
  await answer.press("Enter");
  await expect(page.getByText(/Move the meter to a bright stripe/)).toBeVisible();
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

for (const [query, out] of [
  ["", "Waves meeting"],
  ["?s=grating&y=39", "Two paths"],
] as const)
  test(`with ${out} and every part open, it has no serious accessibility issues`, async ({
    page,
  }) => {
    await openSim(page, ID, query);
    await tool(page, out).click();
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
  const wave = page.locator('.ls-in [data-row="0"] .ls-in-wave');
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
