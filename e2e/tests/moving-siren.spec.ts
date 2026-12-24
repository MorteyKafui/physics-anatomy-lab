import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Moving siren, on the shared simulation screen (ADRs 0049, 0061 and 0068).
const ID = "moving-siren";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const slider = (page: Page, name: string) => page.getByRole("slider", { name, exact: true });
/** Where the siren is, m past the microphone. */
const place = async (page: Page) =>
  Number(await page.locator('[data-draw="siren"]').getAttribute("data-at"));
const meter = (page: Page) => page.locator('[data-digits="heard"]');
const rings = async (page: Page) =>
  ((await page.locator("[data-rings]").getAttribute("d")) ?? "").split("M").length - 1;

test("let go, it goes past, the meter falls, and it says how the pitch changed", async ({
  page,
}) => {
  await openSim(page, ID);
  expect(await place(page)).toBe(-80);
  await expect(meter(page)).toHaveText("767 Hz");
  await button(page, "Let it go").click();
  await expect.poll(() => place(page)).toBeGreaterThan(-60);
  await expect(said(page)).toContainText("The pitch heard fell from 767 Hz to 644 Hz", {
    timeout: 15_000,
  });
  expect(await place(page)).toBe(80);
  await expect(meter(page)).toHaveText("644 Hz");
  await button(page, "Take it back").click();
  expect(await place(page)).toBe(-80);
});

test("what the microphone hears is played as it runs, and stops when it is paused", async ({
  page,
}) => {
  // Counts the notes started and stopped, and keeps the last pitch asked for.
  await page.addInitScript(() => {
    const w = window as unknown as { heard: { on: number; off: number; pitch: number } };
    w.heard = { on: 0, off: 0, pitch: 0 };
    const { start, stop } = OscillatorNode.prototype;
    OscillatorNode.prototype.start = function (...a) {
      w.heard.on++;
      return start.apply(this, a);
    };
    OscillatorNode.prototype.stop = function (...a) {
      w.heard.off++;
      return stop.apply(this, a);
    };
    const glide = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (v, ...a) {
      if (v > 20) w.heard.pitch = v;
      return glide.call(this, v, ...a);
    };
  });
  const sound = () =>
    page.evaluate(
      () => (window as unknown as { heard: { on: number; off: number; pitch: number } }).heard,
    );
  await openSim(page, ID, "?v=100&f=700&d=10");
  expect((await sound()).on).toBe(0);
  await button(page, "Let it go").click();
  await expect.poll(async () => (await sound()).pitch).toBeGreaterThan(900);
  await button(page, "Pause").click();
  const { on, off } = await sound();
  expect(on).toBe(1);
  // Once with its end when it starts, and once when it is cut short.
  expect(off).toBe(2);
});

test("the rings are closer in front than behind, and are measured", async ({ page }) => {
  await openSim(page, ID, "?v=115&f=700&d=25");
  expect(await rings(page)).toBeGreaterThan(5);
  await tool(page, "Measure the gaps").click();
  const bench = page.locator(".dp-svg");
  await expect(bench).toContainText("13.0 m");
  await button(page, "Let it go").click();
  await expect.poll(() => place(page)).toBeGreaterThan(-10);
  await button(page, "Pause").click();
  await expect(bench).toContainText("26.2 m");
  await tool(page, "Waves").click();
  expect(await rings(page)).toBe(0);
});

test("with motion reduced a step at a time moves it, by the same clock", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID, "?v=100&f=700&d=10");
  for (let i = 0; i < 10; i++) await button(page, "Step").click();
  expect(await place(page)).toBeCloseTo(-60, 2);
});

test("the four things to find: faster, further off, an octave, twice as high", async ({ page }) => {
  await openSim(page, ID);
  await type(page, "speed", "60");
  await expect(found(page, "faster")).toContainText("From 30 m/s to 60 m/s");
  await page.waitForTimeout(500);
  await type(page, "aside", "45");
  await expect(found(page, "aside")).toContainText("more gradually at 45 m than at 10 m");
  await type(page, "speed", "114");
  await expect(found(page, "octave")).toContainText("a third of the speed of sound");
  await type(page, "speed", "172");
  await expect(found(page, "double")).toContainText("50% of the speed of sound");
});

test("the siren and the microphone are dragged, and moved by keys", async ({ page }) => {
  await openSim(page, ID);
  const siren = slider(page, "The siren's speed");
  await siren.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "speed")).toHaveValue("31");
  await page.keyboard.press("End");
  await expect(siren).toHaveAttribute("aria-valuetext", "300 metres per second");
  const microphone = slider(page, "The microphone's distance from the track");
  await microphone.focus();
  await page.keyboard.press("ArrowDown");
  await expect(box(page, "aside")).toHaveValue("11");
  await page.keyboard.press("Enter");
  await expect(button(page, "Take it back")).toBeVisible();
  await button(page, "Take it back").click();

  const at = (await microphone.boundingBox())!;
  const bench = (await page.locator(".dp-svg").boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2 + bench.height * 0.12, {
    steps: 4,
  });
  await page.mouse.up();
  const now = Number(await box(page, "aside").inputValue());
  expect(now).toBeGreaterThan(20);
  expect(now).toBeLessThan(35);
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?v=115&f=700&d=25");
  await more(page, "readings");
  await expect(reading(page, "ahead")).toHaveText("1052.7 Hz");
  await expect(reading(page, "shorter")).toHaveText("32.6 cm");
  await expect(reading(page, "sound")).toHaveText("343 m/s");
  await expect(readout(page)).toHaveText("700 Hz at 115 m/s, 25 m away");
  for (const name of ["Waves in front", "Pitch in front"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  }
  await openSim(page, ID, "?v=999&f=cat&d=-4");
  await expect(box(page, "speed")).toHaveValue("300");
  await expect(box(page, "pitch")).toHaveValue("700");
  await expect(box(page, "aside")).toHaveValue("5");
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

test("on a phone the whole track is in view, and nothing runs off the side", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".dp-svg")).toBeInViewport({ ratio: 1 });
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
  await type(page, "speed", "60");
  await expect(found(page, "faster")).toBeVisible();
  await context.setOffline(false);
});
