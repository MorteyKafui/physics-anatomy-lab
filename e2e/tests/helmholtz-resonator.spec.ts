import { helmholtz } from "@pa/physics";
import { expect, test, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";

// The singing flask (a Helmholtz resonator) on the shared simulation screen (Simulation.dc.html,
// ADR 0049). Every number the test expects comes from the model, as the screen's do.
const SIM = `${WEB}/simulations/helmholtz-resonator`;
const FLASK = helmholtz.ROUND_BOTTOM_FLASK;
const f0 = (water: number, temperatureC = 28) =>
  helmholtz.resonantFrequency(FLASK, { waterVolume: water * 1e-6, temperatureC })!;
/** The generator's dial is set to a half hertz. */
const dial = (hz: number) => (Math.round(hz * 2) / 2).toFixed(1);

const reading = (page: Page, id: string) => page.locator(`[data-reading="${id}"]`);
const desktop = (name: string) => name === "desktop";

/** On a phone the panel is a bottom sheet: open the tab that holds a section. */
async function show(page: Page, tab: "Change" | "See" | "Readings" | "Try this" | "Why") {
  const tabs = page.getByRole("tablist", { name: "Panel" });
  // On a phone the tabs come with the page's script: wait for them rather than race it.
  if (page.viewportSize()!.width > 640) return;
  await expect(tabs).toBeVisible();
  const button = tabs.getByRole("tab", { name: tab, exact: true });
  if ((await button.getAttribute("aria-selected")) !== "true") await button.click();
}

async function type(page: Page, label: string, value: string) {
  await show(page, "Change");
  const box = page.getByRole("textbox", { name: label });
  await box.fill(value);
  await box.press("Enter");
}
const setWater = (page: Page, cm3: number) =>
  type(page, "Water in the flask, V_w, in cubic centimetres", String(cm3));
const setFrequency = (page: Page, hz: string) => type(page, "Signal generator, f, in hertz", hz);

test.beforeEach(async ({ page }) => {
  // The first-run tour has its own tests (simulation-tour.spec.ts); here it has been seen.
  await page.addInitScript(() =>
    window.localStorage.setItem("pa.sim.tour:helmholtz-resonator", "1"),
  );
  await page.goto(SIM);
  await expect(page.getByRole("heading", { level: 1, name: /Singing flask/ })).toBeVisible();
});

test("opens with 150 cm³ of water, every reading from the model", async ({ page }) => {
  await show(page, "Readings");
  await expect(reading(page, "speed")).toHaveText(`${helmholtz.speedOfSound(28)!.toFixed(1)} m/s`);
  await expect(reading(page, "air")).toHaveText("400 cm³");
  await expect(reading(page, "f0")).toHaveText(`${f0(150).toFixed(1)} Hz`);
  await expect(reading(page, "match")).toHaveText("Below the flask's note");
  await expect(page.locator("[data-readout]")).toContainText(
    `f ${dial(f0(150) * 0.92)} Hz · f₀ ${f0(150).toFixed(1)} Hz`,
  );
});

test("tuning to resonance makes the flask sing, and the prompt says so", async ({ page }) => {
  await show(page, "Change");
  await page.getByRole("button", { name: "Tune to resonance" }).click();
  await expect(page.locator('[data-control="frequency"] output')).toHaveText(`${dial(f0(150))} Hz`);
  await show(page, "Readings");
  await expect(reading(page, "match")).toHaveText("In resonance: the flask sings");
  await show(page, "Try this");
  await expect(page.locator('[data-prompt="sing"]')).toContainText("You found it.");
  await show(page, "Change");
  await page.getByRole("button", { name: "Play the note" }).click();
  await expect(page.getByRole("status").filter({ hasText: "The flask sings loudly" })).toHaveText(
    `The flask sings loudly: ${dial(f0(150))} Hz is its note.`,
  );
});

test("a quarter of the air doubles the note", async ({ page }) => {
  await setWater(page, 450);
  await show(page, "Readings");
  await expect(reading(page, "air")).toHaveText("100 cm³");
  await expect(reading(page, "f0")).toHaveText(`${f0(450).toFixed(1)} Hz`);
  await show(page, "Try this");
  await expect(page.locator('[data-prompt="double"]')).toContainText("You found it.");
});

test("warmer air raises the flask's note", async ({ page }) => {
  await setFrequency(page, dial(f0(150)));
  await type(page, "Room temperature, θ, in degrees Celsius", "38");
  await show(page, "Readings");
  await expect(reading(page, "f0")).toHaveText(`${f0(150, 38).toFixed(1)} Hz`);
  await setFrequency(page, dial(f0(150, 38)));
  await show(page, "Try this");
  await expect(page.locator('[data-prompt="warm"]')).toContainText("You found it.");
});

test("the apparatus's keys tune the generator and pour water", async ({ page }) => {
  const start = Number(dial(f0(150) * 0.92));
  const apparatus = page.getByRole("slider", { name: /^Singing flask/ });
  await apparatus.focus();
  await apparatus.press("ArrowRight");
  await show(page, "Change");
  await expect(page.locator('[data-control="frequency"] output')).toHaveText(
    `${(start + 1).toFixed(1)} Hz`,
  );
  await apparatus.press("Shift+ArrowLeft");
  await expect(page.locator('[data-control="frequency"] output')).toHaveText(
    `${(start - 9).toFixed(1)} Hz`,
  );
  await apparatus.press("ArrowUp");
  await expect(page.locator('[data-control="water"] output')).toHaveText("155 cm³");
  await expect(apparatus).toHaveAttribute(
    "aria-valuetext",
    `${(start - 9).toFixed(1)} Hz; the flask sings at ${f0(155).toFixed(1)} Hz`,
  );
});

test("dragging across the bench tunes the generator", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "A mouse drag; a phone uses the controls");
  const stage = page.getByRole("slider", { name: /^Singing flask/ });
  const box = (await stage.boundingBox())!;
  const value = page.locator('[data-control="frequency"] output');
  const before = Number.parseFloat((await value.textContent()) ?? "0");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 15, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(async () => Number.parseFloat((await value.textContent()) ?? "0"))
    .toBeGreaterThan(before);
});

test("a share link opens on its set-up; nonsense in it is refused", async ({ page }) => {
  await page.goto(`${SIM}?w=300&f=250.5&t=20`);
  await show(page, "Change");
  await expect(page.locator('[data-control="water"] output')).toHaveText("300 cm³");
  await expect(page.locator('[data-control="frequency"] output')).toHaveText("250.5 Hz");
  await expect(page.locator('[data-control="temperature"] output')).toHaveText("20 °C");
  await page.goto(`${SIM}?w=9000&f=-3&t=abc`);
  await show(page, "Change");
  await expect(page.locator('[data-control="water"] output')).toHaveText("450 cm³");
  await expect(page.locator('[data-control="frequency"] output')).toHaveText("100.0 Hz");
  await expect(page.locator('[data-control="temperature"] output')).toHaveText("28 °C");
});

test("the layers and the legend pick out the hidden physics and the parts", async ({ page }) => {
  await show(page, "See");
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

test("the parts are drawn in their real materials, and the line drawing is a switch away", async ({
  page,
}) => {
  const svg = page.locator("svg.hz-svg");
  for (const material of ["glass", "bench-wood", "cork", "chrome", "cast-iron", "red-plastic"])
    await expect(svg.locator(`[data-material="${material}"]`).first()).toBeAttached();
  // The water in the flask and in the measuring cylinder is drawn from the model.
  await expect(svg.locator("[data-water] .hz-water")).toHaveCount(1);
  await expect(svg.locator("[data-cylwater] .hz-water")).toHaveCount(1);
  await page.getByRole("button", { name: "Line drawing" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-colour", "line");
  await page.getByRole("button", { name: "Real colour" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-colour", "line");
});

test("the generator's display shows its frequency", async ({ page }) => {
  await setFrequency(page, "321.5");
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
  await page.addInitScript(() =>
    window.localStorage.setItem("pa.sim.tour:helmholtz-resonator", "1"),
  );
  await page.goto(SIM);
  await expect(page.getByText("Your device asks for reduced motion")).toBeVisible();
  await show(page, "Change");
  await page.getByRole("button", { name: "Tune to resonance" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Tuned to the flask's note" }),
  ).toBeVisible();
  await context.close();
});

test("after one visit it works with no connection", async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await show(page, "Change");
  await page.getByRole("button", { name: "Tune to resonance" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Tuned to the flask's note" }),
  ).toBeVisible();
  await context.setOffline(false);
});
