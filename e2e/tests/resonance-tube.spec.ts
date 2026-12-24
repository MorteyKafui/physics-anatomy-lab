import { endCorrection, resonanceLength, speedOfSound, wavelength } from "@pa/physics";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";
import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The resonance tube on the shared simulation screen (redesign/sims.html, ADR 0061). Every
// number the test expects comes from the model, as the screen's do: the figure's tube is 1 m long
// with a 2.0 cm inside radius.
const SIM = `${WEB}/simulations/resonance-tube`;
const tube = (temperatureC: number) => ({ length: 1, radius: 0.02, temperatureC });
const cm = (m: number) => (m * 100).toFixed(1);
const l1 = (f: number, c = 28) => resonanceLength(tube(c), f, 1)!;
const l2 = (f: number, c = 28) => resonanceLength(tube(c), f, 2)!;

const desktop = (name: string) => name === "desktop";
const chooseFork = (page: Page, f: string) =>
  page
    .getByRole("group", { name: "The school set of forks" })
    .getByRole("button", { name: f })
    .click();

test.beforeEach(async ({ page }) => {
  await openSim(page, "resonance-tube");
  await expect(page.getByRole("heading", { level: 1, name: /Resonance tube/ })).toBeVisible();
});

test("opens short of the 512 Hz fork's first resonance, every reading from the model", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Where does the tube boom?");
  await more(page, "readings");
  await expect(reading(page, "speed")).toHaveText(`${speedOfSound(28)!.toFixed(1)} m/s`);
  await expect(reading(page, "lambda")).toHaveText(`${wavelength(tube(28), 512)!.toFixed(3)} m`);
  await expect(reading(page, "e")).toHaveText(`${cm(endCorrection(tube(28))!)} cm`);
  await expect(reading(page, "l1")).toHaveText(`${cm(l1(512))} cm`);
  await expect(reading(page, "l2")).toHaveText(`${cm(l2(512))} cm`);
  await expect(reading(page, "match")).toHaveText("Not in resonance");
  await expect(readout(page)).toContainText("L 13.0 cm · fork 512 Hz");
});

test("the five things to find: two booms, the ruler between them, a warmer room, an open end", async ({
  page,
}) => {
  const card = page.getByRole("region", { name: "Try this" });
  await expect(card).toContainText("Find the first boom.");
  await type(page, "air", cm(l1(512)));
  await expect(page.locator("[data-watch]")).toContainText("100");
  await expect(found(page, "first")).toContainText(`The tube booms with ${cm(l1(512))} cm of air`);
  await type(page, "air", cm(l2(512)));
  await expect(found(page, "second")).toContainText(
    `The second boom needs ${cm(l2(512))} cm of air`,
  );
  // The ruler: its ends follow the keys as well as a finger, 1 mm a press and 1 cm with Shift.
  await expect(card).toContainText(
    `Measure from the first boom, ${cm(l1(512))} cm down, to the second, ${cm(l2(512))} cm down.`,
  );
  await tool(page, "Ruler").click();
  const [first, second] = [
    page.getByRole("slider", { name: "Ruler, first end" }),
    page.getByRole("slider", { name: "Ruler, second end" }),
  ];
  await first.focus();
  await first.press("Home");
  for (let i = 0; i < 16; i++) await first.press("Shift+ArrowDown");
  await second.focus();
  for (let i = 0; i < 36; i++) await second.press("Shift+ArrowDown");
  // 16 cm to 50 cm: 34 cm, half a wavelength of this note.
  await expect(second).toHaveAttribute(
    "aria-valuetext",
    "50.0 centimetres down; the ruler reads 34.0 centimetres",
  );
  const v = 2 * 0.34 * 512;
  await expect(found(page, "gap")).toContainText(`= ${v.toFixed(0)} m/s`);
  // Warmer air carries sound faster, so the same boom is further down.
  await type(page, "temperature", "38");
  await more(page, "readings");
  await expect(reading(page, "l2")).toHaveText(`${cm(l2(512, 38))} cm`);
  await type(page, "air", cm(l2(512, 38)));
  await expect(found(page, "warm")).toBeVisible();
  await type(page, "temperature", "28");
  await page.locator('[data-control="bottom"]').getByRole("button", { name: "Open" }).click();
  await type(page, "air", "31.6");
  await expect(found(page, "open")).toContainText("about twice the 15.8 cm");
  await expect(card).toContainText("You found them all");
});

test("the ruler's ends can be dragged", async ({ page }) => {
  await tool(page, "Ruler").click();
  const end = page.getByRole("slider", { name: "Ruler, second end" });
  const at = (await end.boundingBox())!;
  const before = Number(await end.getAttribute("aria-valuenow"));
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2 + 80, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => Number(await end.getAttribute("aria-valuenow")))
    .toBeGreaterThan(before + 8);
});

test("the sound meter reads most at the water, and least at a node of pressure", async ({
  page,
}) => {
  await type(page, "air", cm(l2(512)));
  const meter = page.getByRole("slider", { name: "Sound meter, depth down the tube" });
  const squeeze = async () =>
    Number(/: (\d+)% of the/.exec((await meter.getAttribute("aria-valuetext")) ?? "")?.[1] ?? -1);
  await meter.focus();
  await meter.press("End");
  await expect.poll(squeeze).toBeGreaterThan(97);
  // A quarter of a wavelength above the water the air moves most and is squeezed least.
  const node = l2(512) - wavelength(tube(28), 512)! / 4;
  await meter.press("Home");
  for (let i = 0; i < Math.round(node * 100); i++) await meter.press("ArrowDown");
  await expect.poll(squeeze).toBeLessThan(6);
  await expect(page.locator(".rt-in-number")).toHaveText(`${await squeeze()}%`);
  // Put away, it is gone.
  await tool(page, "Sound meter").click();
  await expect(meter).toHaveCount(0);
});

test("the two waves have a key, and are named", async ({ page }) => {
  const inside = page.locator("[data-inside].rt-in");
  await expect(inside.locator(".rt-in-down")).toHaveCount(0);
  await tool(page, "Two waves").click();
  for (const which of ["down", "up", "sum"])
    await expect(inside.locator(`.rt-in-${which}`)).toBeVisible();
});

test("striking the fork at resonance makes the tube boom", async ({ page }) => {
  await type(page, "air", cm(l1(512)));
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(said(page)).toHaveText(`The tube booms: resonance at L = ${cm(l1(512))} cm.`);
});

test("a fork's note can be typed, or picked from the school set", async ({ page }) => {
  await chooseFork(page, "256");
  await type(page, "air", cm(l1(256)));
  await more(page, "readings");
  await expect(reading(page, "match")).toHaveText("In resonance: the first, L₁");
  await type(page, "fork", "440");
  await expect(reading(page, "l1")).toHaveText(`${cm(l1(440))} cm`);
  await expect(page).toHaveURL(/fork=440/);
});

test("the ± buttons, the slider's keys and the apparatus's keys move the water", async ({
  page,
}) => {
  const air = page.locator('[data-control="air"]');
  const value = box(page, "air");
  await air.getByRole("button", { name: "More by 1 cm" }).click();
  await expect(value).toHaveValue("14.0");
  await air.getByRole("button", { name: "Less by 0.1 cm" }).click();
  await expect(value).toHaveValue("13.9");
  const apparatus = page.getByRole("slider", { name: /^Resonance tube/ });
  await apparatus.focus();
  // Up raises the water: a shorter air column.
  await apparatus.press("ArrowUp");
  await expect(value).toHaveValue("13.8");
  await apparatus.press("Shift+ArrowDown");
  await expect(value).toHaveValue("14.8");
  await expect(apparatus).toHaveAttribute("aria-valuetext", "L = 14.8 cm");
  await expect(page).toHaveURL(/l=14\.8/);
});

test("every tool out and every part open, it has no serious accessibility issues", async ({
  page,
}) => {
  await tool(page, "Ruler").click();
  await tool(page, "Two waves").click();
  await tool(page, "Record this").click();
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
});

test("dragging the water down lengthens the air column", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "A mouse drag; a phone uses the controls");
  const stage = page.getByRole("slider", { name: /^Resonance tube/ });
  const drawn = (await stage.boundingBox())!;
  const value = box(page, "air");
  const before = await value.inputValue();
  await page.mouse.move(drawn.x + drawn.width / 2, drawn.y + drawn.height / 2);
  await page.mouse.down();
  await page.mouse.move(drawn.x + drawn.width / 2, drawn.y + drawn.height / 2 + 60, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Number(await value.inputValue())).toBeGreaterThan(Number(before));
});

test("a share link opens on its set-up; nonsense in it is refused", async ({ page }) => {
  await page.goto(`${SIM}?l=40.5&fork=384&t=20`);
  await expect(box(page, "air")).toHaveValue("40.5");
  await expect(box(page, "temperature")).toHaveValue("20");
  await expect(page.getByRole("button", { name: "384" })).toHaveAttribute("aria-pressed", "true");
  await page.goto(`${SIM}?l=500&fork=x&t=-90`);
  await expect(box(page, "air")).toHaveValue("96.0");
  await expect(box(page, "temperature")).toHaveValue("10");
  await expect(page.getByRole("button", { name: "512" })).toHaveAttribute("aria-pressed", "true");
});

test("the layers and the legend pick out the hidden physics and the parts", async ({ page }) => {
  await more(page, "see");
  await page.getByRole("checkbox", { name: "The end correction, e" }).check();
  await expect(page.locator(".rt-svg text").filter({ hasText: /^e = / })).toHaveText(
    `e = ${cm(endCorrection(tube(28))!)} cm`,
  );
  await page.getByRole("checkbox", { name: "Labels on the parts" }).check();
  await expect(page.locator(".rt-overlay .rt-letter")).toHaveCount(6);
  const part = page.getByRole("button", { name: "B Reservoir and rubber tubing" });
  await part.click();
  await expect(part).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("svg.rt-svg[data-pick='reservoir']")).toHaveCount(1);
});

test("open at the bottom: no water, sliding glass, and its first boom at twice the length", async ({
  page,
}) => {
  await openSim(page, "resonance-tube");
  const reservoir = page.locator('.rt-svg .it[data-piece="reservoir"]').first();
  await expect(reservoir).toBeVisible();
  await page.locator('[data-control="bottom"]').getByRole("button", { name: "Open" }).click();
  await expect(reservoir).toBeHidden();
  await expect(page.locator(".rt-band")).toHaveCount(2);
  // Three lengths of 30 cm slide no shorter and no longer than this.
  await expect(box(page, "air")).toHaveValue("30.0");
  await type(page, "air", "99");
  await expect(box(page, "air")).toHaveValue("86.0");
  await type(page, "air", "31.6");
  await expect(page.locator("[data-watch]")).toContainText("100");
  const happens = page.locator(".sim-happens");
  await expect(happens).toContainText("L = 1 × 0.6795 ÷ 2 − 2 × 0.012 = 0.316 m");
  await expect(happens).toContainText("in step");
  await page.locator('[data-control="bottom"]').getByRole("button", { name: "water" }).click();
  await expect(reservoir).toBeVisible();
  await expect(page.locator(".rt-band")).toHaveCount(0);
});

test("the booms can be gone to by number, once the first is found by hand", async ({ page }) => {
  await openSim(page, "resonance-tube");
  const cases = page.locator('[data-control="cases"]');
  await expect(cases).toHaveCount(0);
  await type(page, "air", "15.8");
  await expect(found(page, "first")).toBeVisible();
  await expect(cases.getByRole("button", { name: "The first" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await cases.getByRole("button", { name: "The third" }).click();
  await expect(box(page, "air")).toHaveValue("83.7");
  // The lowest fork has only one boom in the tube.
  await type(page, "fork", "256");
  await expect(cases).toContainText("fit in the tube with this fork: 1");
});

test("the echoes drawn apart have a key of their own", async ({ page }) => {
  await openSim(page, "resonance-tube");
  await more(page, "see");
  await page.getByRole("checkbox", { name: "The sound's first three trips down, apart" }).check();
  await expect(
    page.locator(".rt-in svg text").filter({ hasText: /^(Second time|2nd)$/ }),
  ).toHaveCount(1);
});

test("the unmarked fork's note is found from two booms, and nothing says it before", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.5));
  await openSim(page, "resonance-tube");
  await more(page, "puzzles");
  await page.locator('[data-start="fork"]').click();
  await expect(page.locator('[data-control="fork"]')).toHaveCount(0);
  await expect(page.locator(".sim-happens")).toHaveCount(0);
  await expect(page.locator(".sim-graph svg")).toHaveCount(0);
  await page.getByRole("button", { name: "Strike the fork" }).first().click();
  await expect(said(page)).toContainText("The unmarked fork is struck");
  const card = page.locator('[data-puzzle="fork"]');
  const answer = async (value: string) => {
    await card.locator("input").fill(value);
    await card.getByRole("button", { name: "Check" }).click();
  };
  await answer("512");
  await expect(card).toContainText("Note the length at the first boom");
  await answer("452");
  await expect(card.locator("[data-right]")).toContainText("450 Hz");
  await expect(box(page, "fork")).toHaveValue("450.0");
});

test("the parts are drawn in their real materials", async ({ page }) => {
  const svg = page.locator("svg.rt-svg");
  for (const material of ["glass", "chrome", "cast-iron", "steel", "rule"])
    await expect(svg.locator(`[data-material="${material}"]`).first()).toBeAttached();
  // Real colour is the only way it is drawn (ADR 0055).
  await expect(page.getByRole("button", { name: "Line drawing" })).toHaveCount(0);
});

test("a snapshot downloads a picture of the apparatus", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "The download is the same on a phone");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Snapshot" }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^resonance-tube-.*\.png$/);
});

test("on a phone the whole apparatus fits, and the page still scrolls past it", async ({
  page,
}, info) => {
  test.skip(desktop(info.project.name), "Phone only");
  const stage = page.getByRole("slider", { name: /^Resonance tube/ });
  const box = (await stage.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await expect(stage).toHaveCSS("touch-action", "pan-y pinch-zoom");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("with reduced motion the apparatus is drawn still", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await openSim(page, "resonance-tube", `?l=${cm(l1(512))}`);
  await expect(page.getByText("Your device asks for reduced motion")).toBeVisible();
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(said(page)).toContainText("The tube booms");
  // The still frame draws the standing wave at once.
  await expect(page.locator(".rt-svg .rt-env")).toHaveCount(1);
  await context.close();
});

test("after one visit it works with no connection", async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await onDevice(page, "resonance-tube");
  await context.setOffline(true);
  await page.reload();
  await type(page, "air", cm(l1(512)));
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(said(page)).toContainText("The tube booms");
  await context.setOffline(false);
});
