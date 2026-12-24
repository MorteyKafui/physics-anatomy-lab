import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The Doppler effect, on the shared simulation screen (ADRs 0049, 0061 and 0068).
const ID = "doppler-effect";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const slider = (page: Page, name: string) => page.getByRole("slider", { name, exact: true });
/** Where the siren or the microphone is, m along the track. */
const place = async (page: Page, of = "siren") =>
  Number(await page.locator(`[data-draw="${of}"]`).getAttribute("data-at"));
/** What happens in the case chosen, under it: a row's value and how it changed. */
const row = (page: Page, id: string) => page.locator(`[data-happens] [data-row="${id}"]`);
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
  expect(await place(page)).toBe(85);
  await expect(meter(page)).toHaveText("644 Hz");
  await button(page, "Put it back").click();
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
  await openSim(page, ID, "?case=past&vs=100&f=700&d=10");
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
  await openSim(page, ID, "?case=past&vs=115&f=700&d=25");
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
  await openSim(page, ID, "?case=past&vs=100&f=700&d=10");
  for (let i = 0; i < 10; i++) await button(page, "Step").click();
  expect(await place(page)).toBeCloseTo(-60, 2);
});

test("each case has its formula, its numbers and what happens to each quantity", async ({
  page,
}) => {
  await openSim(page, ID, "?case=past&vs=30&vo=30&f=700&d=10");
  const formula = page.locator(".sim-formula");
  for (const [name, form, heard, wave, meet, pitch] of [
    ["Siren comes closer", "f × c ÷ (c − vs)", "767 Hz", "shorter", "the same", "higher"],
    ["Siren goes away", "f × c ÷ (c + vs)", "644 Hz", "longer", "the same", "lower"],
    ["Microphone comes closer", "f × (c + vo) ÷ c", "761 Hz", "the same", "faster", "higher"],
    ["Microphone goes away", "f × (c − vo) ÷ c", "639 Hz", "the same", "slower", "lower"],
    ["Both come closer", "f × (c + vo) ÷ (c − vs)", "834 Hz", "shorter", "faster", "higher"],
    ["Both go away", "f × (c − vo) ÷ (c + vs)", "587 Hz", "longer", "slower", "lower"],
    [
      "Siren follows the microphone",
      "f × (c − vo) ÷ (c − vs)",
      "700 Hz",
      "shorter",
      "slower",
      "the same",
    ],
  ] as const) {
    await button(page, name).click();
    await expect(formula).toContainText(form);
    await expect(formula).toContainText(`= ${heard}`);
    await expect(meter(page)).toHaveText(heard);
    await expect(row(page, "wave")).toContainText(wave);
    await expect(row(page, "sound")).toContainText("the same");
    await expect(row(page, "meet")).toContainText(meet);
    await expect(row(page, "pitch").locator("small")).toHaveText(pitch);
  }
  await button(page, "Siren goes past").click();
  await expect(row(page, "pitch")).toContainText("700 Hz → 767 Hz coming, 644 Hz going");
});

test("only what should move moves, and it says what was heard", async ({ page }) => {
  await openSim(page, ID, "?case=mic-to&vo=100&f=700");
  await expect(slider(page, "The siren's speed")).toHaveCount(0);
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("904 Hz all the way: 204 Hz higher", { timeout: 10_000 });
  expect(await place(page)).toBe(-60);
  expect(await place(page, "microphone")).toBe(-36);
  await button(page, "Both go away").click();
  await expect(slider(page, "The siren's speed")).toBeVisible();
  await button(page, "Let it go").click();
  await expect.poll(() => place(page)).toBeLessThan(-14);
  await expect.poll(() => place(page, "microphone")).toBeGreaterThan(14);
});

test("the four things to find: an octave, the highest, not the same, no change", async ({
  page,
}) => {
  await openSim(page, ID);
  await type(page, "siren", "114");
  await expect(found(page, "octave")).toContainText("a third of the speed of sound");
  await button(page, "Both come closer").click();
  await expect(found(page, "both")).toContainText("both effects raise the pitch");
  await button(page, "Siren comes closer").click();
  await page.waitForTimeout(500);
  await type(page, "mic", "114");
  await page.waitForTimeout(500);
  await button(page, "Microphone comes closer").click();
  await expect(found(page, "swap")).toContainText("1048 Hz when the siren moves, but 932 Hz");
  await button(page, "Siren follows the microphone").click();
  await expect(found(page, "same")).toContainText("700 Hz is heard");
});

test("the siren and the microphone are dragged, and moved by keys", async ({ page }) => {
  await openSim(page, ID);
  const siren = slider(page, "The siren's speed");
  await siren.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "siren")).toHaveValue("31");
  await page.keyboard.press("End");
  await expect(siren).toHaveAttribute("aria-valuetext", "300 metres per second");
  const microphone = slider(page, "The microphone's distance from the track");
  await microphone.focus();
  await page.keyboard.press("ArrowDown");
  await expect(box(page, "aside")).toHaveValue("11");
  await page.keyboard.press("Enter");
  await expect(button(page, "Put it back")).toBeVisible();
  await button(page, "Put it back").click();

  const bench = (await page.locator(".dp-svg").boundingBox())!;
  const drag = async (name: string, dx: number, dy: number) => {
    const at = (await slider(page, name).boundingBox())!;
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      at.x + at.width / 2 + dx * bench.width,
      at.y + at.height / 2 + dy * bench.height,
      { steps: 4 },
    );
    await page.mouse.up();
  };
  await drag("The microphone's distance from the track", 0, 0.12);
  const now = Number(await box(page, "aside").inputValue());
  expect(now).toBeGreaterThan(20);
  expect(now).toBeLessThan(35);
  // Pulled the way it goes, to the left, the microphone goes faster.
  await button(page, "Both come closer").click();
  await drag("The microphone's speed", -0.1, 0);
  expect(Number(await box(page, "mic").inputValue())).toBeGreaterThan(100);
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?case=both-to&vs=115&vo=50&f=700");
  await more(page, "readings");
  await expect(reading(page, "heard")).toHaveText("1206.1 Hz");
  await expect(reading(page, "wave")).toHaveText("32.6 cm");
  await expect(reading(page, "meet")).toHaveText("393.2 m/s");
  await expect(readout(page)).toHaveText("700 Hz sent, 1206 Hz heard");
  for (const name of ["Wavelength", "Frequency"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  }
  await openSim(page, ID, "?case=up&vs=999&f=cat&d=-4");
  await expect(button(page, "Siren goes past")).toHaveAttribute("aria-pressed", "true");
  await expect(box(page, "siren")).toHaveValue("300");
  await expect(box(page, "pitch")).toHaveValue("700");
  await expect(box(page, "aside")).toHaveValue("5");
});

test("a speed trap: the speed is nowhere to be seen, and the two pitches give it", async ({
  page,
}) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="trap"]').click();
  for (const id of ["case", "siren", "mic", "aside"])
    await expect(page.locator(`[data-control="${id}"]`)).toHaveCount(0);
  await expect(slider(page, "The siren's speed")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await expect(page.locator(".sim-hint")).toContainText("read the meter");
  const high = parseFloat((await meter(page).textContent())!);
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("The pitch heard fell from", { timeout: 20_000 });
  const low = parseFloat((await meter(page).textContent())!);
  // The whole run is still on the graph, to be read back: the pen is at its right-hand edge.
  const drawn = await page.locator('[data-track="heard"]').evaluate((svg) => {
    const pen = svg.querySelector(".now-line")!.getBoundingClientRect().x;
    const line = svg.querySelector('.line[data-line="0"]')!.getBoundingClientRect();
    return { pen: pen - line.x, wide: line.width };
  });
  expect(drawn.wide).toBeGreaterThan(200);
  expect(drawn.pen).toBeGreaterThan(drawn.wide * 0.98);
  expect(low).toBeLessThan(high);
  const answer = page.getByRole("textbox", { name: /Speed of the siren/ });
  await answer.fill("299");
  await answer.press("Enter");
  await expect(page.locator("[data-puzzle-said]")).toContainText("Read the meter as it comes");
  await answer.fill(((343 * (high - low)) / (high + low)).toFixed(0));
  await answer.press("Enter");
  await expect(page.locator("[data-puzzle-said][data-right]")).toContainText("km/h");
  await button(page, "Back to exploring").click();
  await expect(slider(page, "The siren's speed")).toHaveCount(1);
});

test("a guess about a siren that comes nearer lets it go, and the pitch holds", async ({
  page,
}) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="nearer"]').click();
  await button(page, "Rise all the way").click();
  await expect(page.locator("[data-puzzle-said]")).toContainText("steady");
  await expect.poll(() => place(page)).toBeGreaterThan(-60);
  await expect(meter(page)).toHaveText("767 Hz");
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

test("faster than sound: quiet, a boom behind the siren, then two notes at once", async ({
  page,
}) => {
  await openSim(page, ID);
  await button(page, "Siren faster than sound").click();
  await expect(meter(page)).toHaveText("Quiet");
  await expect(page.locator("[data-cone]")).toHaveAttribute("d", /^M/);
  await expect(page.locator(".sim-formula").first()).toContainText(
    "343.2 ÷ 480 = 0.715, so θ = 45.6°",
  );
  await tool(page, "Measure the gaps").click();
  await expect(page.locator("[data-angle]")).toHaveText("45.6°");
  // On the board, also at the left-hand end where it waits.
  const [text, stage] = await Promise.all([
    page.locator("[data-angle]").boundingBox(),
    page.locator(".dp-stage").boundingBox(),
  ]);
  expect(text!.x).toBeGreaterThanOrEqual(stage!.x);
  await button(page, "Let it go").click();
  await expect(said(page)).toContainText("already 10 m past the microphone", { timeout: 15_000 });
  await expect(meter(page)).toHaveText("299 Hz");
  await expect(page.locator("[data-boom]")).toHaveCount(0);
  // Looked back at: silence before the boom, and the graph has no line there.
  const graph = page.locator(".sim-scrub");
  await graph.press("Home");
  await expect(meter(page)).toHaveText("Quiet");
  await expect(page.locator(".sim-read")).toContainText("Forwards –");
  // Stepped to 0.185 s it is still quiet, with the siren gone by; the cone comes at 0.187 s.
  for (let i = 0; i < 3; i++) await graph.press("Shift+ArrowRight");
  for (let i = 0; i < 7; i++) await graph.press("ArrowRight");
  await expect(meter(page)).toHaveText("Quiet");
  expect(await place(page)).toBeGreaterThan(5);
  await graph.press("ArrowRight");
  await expect(meter(page)).toHaveText("BOOM");
  await expect(page.locator("[data-boom]")).toHaveCount(1);
  // Back to a siren slower than sound, as it was.
  await button(page, "Siren goes past").click();
  await expect(meter(page)).toHaveText("767 Hz");
  await expect(page.locator("[data-cone]")).toHaveAttribute("d", "");
});

test("faster than sound there are three things to find, and it is shared by its link", async ({
  page,
}) => {
  await openSim(page, ID, "?case=faster&vf=500&d=10");
  await expect(box(page, "faster")).toHaveValue("500");
  await type(page, "faster", "685");
  await expect(found(page, "thirty")).toBeVisible();
  await type(page, "aside", "45");
  await expect(page).toHaveURL(/case=faster/);
  await expect(page).toHaveURL(/vf=685/);
  await more(page, "readings");
  await expect(reading(page, "times")).toContainText("2.00");
  const siren = slider(page, "The siren's speed");
  await siren.press("End");
  await expect(box(page, "faster")).toHaveValue("700");
});

test("a speed read from the cone, with nothing else to say it", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="cone"]').click();
  await expect(page.locator('[data-control="faster"]')).toHaveCount(0);
  await expect(slider(page, "The siren's speed")).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await tool(page, "Measure the gaps").click();
  const angle = parseFloat((await page.locator("[data-angle]").textContent())!);
  const answer = page.getByRole("textbox", { name: /Speed of the siren/ });
  await answer.fill((343 / Math.sin((angle * Math.PI) / 180)).toFixed(0));
  await answer.press("Enter");
  await expect(page.locator("[data-puzzle-said][data-right]")).toContainText("bullet");
});

test("faster than sound, every part open, it has no serious accessibility issues", async ({
  page,
}) => {
  await openSim(page, ID, "?case=faster");
  for (const part of ["see", "readings", "why", "walk", "puzzles"] as const) await more(page, part);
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
  await type(page, "siren", "114");
  await expect(found(page, "octave")).toBeVisible();
  await context.setOffline(false);
});
