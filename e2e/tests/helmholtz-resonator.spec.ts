import AxeBuilder from "@axe-core/playwright";
import { helmholtz } from "@pa/physics";
import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";
import { box, found, more, onDevice, openSim, reading, readout, said, type } from "./sims";

// The singing flask (a Helmholtz resonator) on the shared simulation screen (redesign/sims.html,
// ADR 0061). Every number the test expects comes from the model, as the screen's do.
const SIM = `${WEB}/simulations/helmholtz-resonator`;
const FLASK = helmholtz.ROUND_BOTTOM_FLASK;
const f0 = (water: number, temperatureC = 28) =>
  helmholtz.resonantFrequency(FLASK, { waterVolume: water * 1e-6, temperatureC })!;
/** The generator's dial is set to a half hertz. */
const dial = (hz: number) => (Math.round(hz * 2) / 2).toFixed(1);

const desktop = (name: string) => name === "desktop";

test.beforeEach(async ({ page }) => {
  await openSim(page, "helmholtz-resonator");
  await expect(page.getByRole("heading", { level: 1, name: /Singing flask/ })).toBeVisible();
});

test("opens with 150 cm³ of water, every reading from the model", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Why does a bottle hum?");
  await more(page, "readings");
  await expect(reading(page, "speed")).toHaveText(`${helmholtz.speedOfSound(28)!.toFixed(1)} m/s`);
  await expect(reading(page, "air")).toHaveText("400 cm³");
  await expect(reading(page, "f0")).toHaveText(`${f0(150).toFixed(1)} Hz`);
  await expect(reading(page, "match")).toHaveText("Below the flask's note");
  // The set-up is said without giving the answer away.
  await expect(readout(page)).toContainText(`f ${dial(f0(150) * 0.92)} Hz`);
  await expect(readout(page)).not.toContainText(f0(150).toFixed(1));
});

test("the four things to find: its note, another note, twice the note, a warmer room", async ({
  page,
}) => {
  const card = page.getByRole("region", { name: "Try this" });
  // Playing it says which way to go; the button that tunes it is kept back until it is found.
  await page.getByRole("button", { name: "Play the note" }).click();
  await expect(said(page)).toContainText("The flask's own note is higher.");
  const tune = page.getByRole("button", { name: "Tune to resonance" });
  await expect(tune).toHaveCount(0);
  await type(page, "frequency", dial(f0(150)));
  await expect(found(page, "sing")).toBeVisible();
  await page.getByRole("button", { name: "Play the note" }).click();
  await expect(said(page)).toHaveText(`The flask sings loudly: ${dial(f0(150))} Hz is its note.`);
  await expect(card).toContainText("50 cm³ of water or more");
  await type(page, "water", "250");
  await tune.click();
  await expect(box(page, "frequency")).toHaveValue(dial(f0(250)));
  await expect(found(page, "again")).toContainText(
    `It sang at ${f0(150).toFixed(0)} Hz with 400 cm³ of air inside`,
  );
  // A quarter of the air doubles the note.
  await type(page, "water", "450");
  await expect(found(page, "double")).toBeVisible();
  await tune.click();
  await type(page, "temperature", "38");
  await tune.click();
  await expect(found(page, "warm")).toBeVisible();
  await expect(card).toContainText("You found them all");
});

test("the graph can show the note for every volume of air instead", async ({ page }) => {
  const graph = page.getByRole("region", { name: "Graph" });
  await expect(graph).toContainText("Loudness against the note");
  await graph.getByRole("button", { name: "The flask's note" }).click();
  await expect(graph).toContainText("The flask's own note against the air inside");
  await expect(graph.getByRole("img")).toHaveAccessibleName(
    new RegExp(`V = 400 cubic centimetres, f₀ = ${f0(150).toFixed(1)}`),
  );
});

test("the apparatus's keys tune the generator and pour water", async ({ page }) => {
  const start = Number(dial(f0(150) * 0.92));
  const apparatus = page.getByRole("slider", { name: /^Singing flask/ });
  await apparatus.focus();
  await apparatus.press("ArrowRight");
  await expect(box(page, "frequency")).toHaveValue((start + 1).toFixed(1));
  await apparatus.press("Shift+ArrowLeft");
  await expect(box(page, "frequency")).toHaveValue((start - 9).toFixed(1));
  await apparatus.press("ArrowUp");
  await expect(box(page, "water")).toHaveValue("155");
  await expect(apparatus).toHaveAttribute(
    "aria-valuetext",
    `${(start - 9).toFixed(1)} Hz; the flask sings at ${f0(155).toFixed(1)} Hz`,
  );
});

test("dragging across the bench tunes the generator", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "A mouse drag; a phone uses the controls");
  const stage = page.getByRole("slider", { name: /^Singing flask/ });
  const drawn = (await stage.boundingBox())!;
  const value = box(page, "frequency");
  const before = Number(await value.inputValue());
  await page.mouse.move(drawn.x + drawn.width / 2, drawn.y + drawn.height / 2);
  await page.mouse.down();
  await page.mouse.move(drawn.x + drawn.width / 2 + 80, drawn.y + drawn.height / 2 + 15, {
    steps: 6,
  });
  await page.mouse.up();
  await expect.poll(async () => Number(await value.inputValue())).toBeGreaterThan(before);
});

test("a share link opens on its set-up; nonsense in it is refused", async ({ page }) => {
  await page.goto(`${SIM}?w=300&f=250.5&t=20`);
  await expect(box(page, "water")).toHaveValue("300");
  await expect(box(page, "frequency")).toHaveValue("250.5");
  await expect(box(page, "temperature")).toHaveValue("20");
  await page.goto(`${SIM}?w=9000&f=-3&t=abc`);
  await expect(box(page, "water")).toHaveValue("450");
  await expect(box(page, "frequency")).toHaveValue("100.0");
  await expect(box(page, "temperature")).toHaveValue("28");
});

test("its note is worked out twice, from its sizes and as a weight on a spring", async ({
  page,
}) => {
  const happens = page.locator("[data-happens]");
  await expect(happens).toContainText("The loudspeaker plays too low");
  await expect(happens).toContainText("÷ 2π) × √(");
  await expect(happens).toContainText("= 193.6 Hz");
  await expect(happens).toContainText("k = 1.4 × 101325");
  await type(page, "frequency", "193.5");
  await expect(happens).toContainText("In step: the flask sings");
});

test("a covered flask: the cloth hides the water, and only its note tells", async ({ page }) => {
  await more(page, "puzzles");
  await expect(page.locator("[data-cover]")).toBeHidden();
  await page.locator('[data-start="water"]').click();
  await expect(page.locator("[data-cover]")).toBeVisible();
  await expect(page.locator('[data-control="water"]')).toHaveCount(0);
  await expect(page.locator('[data-control="tune"]')).toHaveCount(0);
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  const bench = page.locator(".hz-stage");
  await expect(bench).toHaveAttribute("aria-valuetext", /A cloth hides the water/);
  // The keys that pour water do nothing to what is under it, and the generator still tunes.
  const loud = page.locator("[data-watch]");
  const before = await loud.textContent();
  await bench.focus();
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(300);
  expect(await loud.textContent()).toBe(before);
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "frequency")).toHaveValue("121.0");
  const answer = page.getByRole("textbox", { name: /Water in the flask/ });
  await answer.fill("999");
  await answer.press("Enter");
  await expect(page.getByText(/until the number at the top is close to 100/)).toBeVisible();
  await page.getByRole("button", { name: "Back to exploring" }).click();
  await expect(page.locator("[data-cover]")).toBeHidden();
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  for (const part of ["see", "readings", "why", "walk", "puzzles"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("the layers and the legend pick out the hidden physics and the parts", async ({ page }) => {
  await more(page, "see");
  const plug = page.getByRole("checkbox", { name: "The plug of air in the neck (enlarged)" });
  await expect(plug).toBeChecked();
  await plug.uncheck();
  await expect(page.locator(".hz-layer").filter({ has: page.locator("[data-plug]") })).toBeHidden();
  await page.getByRole("checkbox", { name: "Labels on the parts" }).check();
  await expect(page.locator(".hz-overlay .hz-letter")).toHaveCount(8);
  const part = page.getByRole("button", { name: "E Loudspeaker" });
  await part.click();
  await expect(part).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("svg.hz-svg[data-pick='speaker']")).toHaveCount(1);
});

test("the parts are drawn in their real materials", async ({ page }) => {
  const svg = page.locator("svg.hz-svg");
  for (const material of ["glass", "bench-wood", "cork", "chrome", "cast-iron", "red-plastic"])
    await expect(svg.locator(`[data-material="${material}"]`).first()).toBeAttached();
  // The water in the flask and in the measuring cylinder is drawn from the model.
  await expect(svg.locator("[data-water] .hz-water")).toHaveCount(1);
  await expect(svg.locator("[data-cylwater] .hz-water")).toHaveCount(1);
  // Real colour is the only way it is drawn (ADR 0055).
  await expect(page.getByRole("button", { name: "Line drawing" })).toHaveCount(0);
});

test("the generator's display shows its frequency", async ({ page }) => {
  await type(page, "frequency", "321.5");
  await expect(page.locator("svg.hz-svg [data-digits]")).toHaveText("321.5");
});

test("a snapshot downloads a picture of the apparatus", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "The download is the same on a phone");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Snapshot" }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^helmholtz-resonator-.*\.png$/);
});

test("on a phone the apparatus fits the width", async ({ page }, info) => {
  test.skip(desktop(info.project.name), "Phone only");
  const stage = page.getByRole("slider", { name: /^Singing flask/ });
  const box = (await stage.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("with reduced motion the apparatus is drawn still", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await openSim(page, "helmholtz-resonator");
  await expect(page.getByText("Your device asks for reduced motion")).toBeVisible();
  await type(page, "frequency", dial(f0(150)));
  await page.getByRole("button", { name: "Play the note" }).click();
  await expect(said(page)).toContainText("The flask sings loudly");
  await context.close();
});

test("after one visit it works with no connection", async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await onDevice(page, "helmholtz-resonator");
  await context.setOffline(true);
  await page.reload();
  await type(page, "frequency", dial(f0(150)));
  await page.getByRole("button", { name: "Play the note" }).click();
  await expect(said(page)).toContainText("The flask sings loudly");
  await context.setOffline(false);
});
