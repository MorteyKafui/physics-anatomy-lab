import { endCorrection, resonanceLength, speedOfSound, wavelength } from "@pa/physics";
import { expect, test, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";

// The resonance tube on the shared simulation screen (Simulation.dc.html, ADR 0049). Every
// number the test expects comes from the model, as the screen's do: the figure's tube is 1 m long
// with a 2.0 cm inside radius.
const SIM = `${WEB}/simulations/resonance-tube`;
const tube = (temperatureC: number) => ({ length: 1, radius: 0.02, temperatureC });
const cm = (m: number) => (m * 100).toFixed(1);
const l1 = (f: number, c = 28) => resonanceLength(tube(c), f, 1)!;
const l2 = (f: number, c = 28) => resonanceLength(tube(c), f, 2)!;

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

async function setAir(page: Page, value: string) {
  await show(page, "Change");
  const box = page.getByRole("textbox", { name: "Air column, L (mouth to water), in centimetres" });
  await box.fill(value);
  await box.press("Enter");
}

async function chooseFork(page: Page, f: string) {
  await show(page, "Change");
  await page.getByRole("group", { name: "Tuning fork" }).getByRole("button", { name: f }).click();
}

test.beforeEach(async ({ page }) => {
  // The first-run tour has its own tests (simulation-tour.spec.ts); here it has been seen.
  await page.addInitScript(() => window.localStorage.setItem("pa.sim.tour:resonance-tube", "1"));
  await page.goto(SIM);
  await expect(page.getByRole("heading", { level: 1, name: /Resonance tube/ })).toBeVisible();
});

test("opens at the 512 Hz fork's first resonance, every reading from the model", async ({
  page,
}) => {
  await show(page, "Readings");
  await expect(reading(page, "speed")).toHaveText(`${speedOfSound(28)!.toFixed(1)} m/s`);
  await expect(reading(page, "lambda")).toHaveText(`${wavelength(tube(28), 512)!.toFixed(3)} m`);
  await expect(reading(page, "e")).toHaveText(`${cm(endCorrection(tube(28))!)} cm`);
  await expect(reading(page, "l1")).toHaveText(`${cm(l1(512))} cm`);
  await expect(reading(page, "l2")).toHaveText(`${cm(l2(512))} cm`);
  await expect(reading(page, "match")).toHaveText("In resonance: the first, L₁");
  await expect(page.locator("[data-readout]")).toHaveText(`L ${cm(l1(512))} cm · resonance, n = 1`);
});

test("striking the fork at resonance makes the tube boom", async ({ page }) => {
  await show(page, "Change");
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(page.getByRole("status").filter({ hasText: "The tube booms" })).toHaveText(
    `The tube booms: resonance at L = ${cm(l1(512))} cm.`,
  );
});

test("away from a resonance the tube is quiet; the second one is found", async ({ page }) => {
  await setAir(page, "30");
  await show(page, "Readings");
  await expect(reading(page, "match")).toHaveText("Not in resonance");
  await setAir(page, cm(l2(512)));
  await show(page, "Readings");
  await expect(reading(page, "match")).toHaveText("In resonance: the second, L₂");
  await show(page, "Try this");
  const prompt = page.locator('[data-prompt="second"]');
  await expect(prompt).toContainText("You found it.");
  const v = 2 * 512 * (l2(512) - l1(512));
  await expect(prompt).toContainText(`v = 2f(L₂ − L₁) = ${v.toFixed(1)} m/s`);
});

test("the 256 Hz fork resonates lower down, not quite twice as far", async ({ page }) => {
  await chooseFork(page, "256");
  await setAir(page, cm(l1(256)));
  await show(page, "Try this");
  const prompt = page.locator('[data-prompt="first"]');
  await expect(prompt).toContainText("You found it.");
  await expect(prompt).toContainText(`L₁ = ${cm(l1(256))} cm for 256 Hz`);
});

test("warmer air moves the resonance down the tube", async ({ page }) => {
  await show(page, "Change");
  const room = page.getByRole("textbox", { name: "Room temperature, θ, in degrees Celsius" });
  await room.fill("38");
  await room.press("Enter");
  await show(page, "Readings");
  await expect(reading(page, "l1")).toHaveText(`${cm(l1(512, 38))} cm`);
  await setAir(page, cm(l1(512, 38)));
  await show(page, "Try this");
  await expect(page.locator('[data-prompt="warm"]')).toContainText("You found it.");
});

test("the ± buttons, the slider's keys and the apparatus's keys move the water", async ({
  page,
}) => {
  await show(page, "Change");
  const value = page.locator('[data-control="air"] output');
  const start = Number(cm(l1(512)));
  await page.getByRole("button", { name: "More by 1 cm" }).click();
  await expect(value).toHaveText(`${(start + 1).toFixed(1)} cm`);
  await page.getByRole("button", { name: "Less by 0.1 cm" }).click();
  await expect(value).toHaveText(`${(start + 0.9).toFixed(1)} cm`);
  const apparatus = page.getByRole("slider", { name: /^Resonance tube/ });
  await apparatus.focus();
  // Up raises the water: a shorter air column.
  await apparatus.press("ArrowUp");
  await expect(value).toHaveText(`${(start + 0.8).toFixed(1)} cm`);
  await apparatus.press("Shift+ArrowDown");
  await expect(value).toHaveText(`${(start + 1.8).toFixed(1)} cm`);
  await expect(apparatus).toHaveAttribute("aria-valuetext", `L = ${(start + 1.8).toFixed(1)} cm`);
  await expect(page).toHaveURL(new RegExp(`l=${(start + 1.8).toFixed(1).replace(".", "\\.")}`));
});

test("dragging the water down lengthens the air column", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "A mouse drag; a phone uses the controls");
  const stage = page.getByRole("slider", { name: /^Resonance tube/ });
  const box = (await stage.boundingBox())!;
  const value = page.locator('[data-control="air"] output');
  const before = await value.textContent();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 60, { steps: 6 });
  await page.mouse.up();
  await expect(value).not.toHaveText(before ?? "");
  expect(Number.parseFloat((await value.textContent()) ?? "0")).toBeGreaterThan(
    Number.parseFloat(before ?? "0"),
  );
});

test("a share link opens on its set-up; nonsense in it is refused", async ({ page }) => {
  await page.goto(`${SIM}?l=40.5&fork=384&t=20`);
  await show(page, "Change");
  await expect(page.locator('[data-control="air"] output')).toHaveText("40.5 cm");
  await expect(page.locator('[data-control="temperature"] output')).toHaveText("20 °C");
  await expect(page.getByRole("button", { name: "384" })).toHaveAttribute("aria-pressed", "true");
  await page.goto(`${SIM}?l=500&fork=1&t=-90`);
  await show(page, "Change");
  await expect(page.locator('[data-control="air"] output')).toHaveText("96.0 cm");
  await expect(page.locator('[data-control="temperature"] output')).toHaveText("10 °C");
  await expect(page.getByRole("button", { name: "512" })).toHaveAttribute("aria-pressed", "true");
});

test("the layers and the legend pick out the hidden physics and the parts", async ({ page }) => {
  await show(page, "See");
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

test("the parts are drawn in their real materials, and the line drawing is a switch away", async ({
  page,
}) => {
  const svg = page.locator("svg.rt-svg");
  for (const material of ["glass", "chrome", "cast-iron", "steel", "rule"])
    await expect(svg.locator(`[data-material="${material}"]`).first()).toBeAttached();
  await page.getByRole("button", { name: "Line drawing" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-colour", "line");
  await page.getByRole("button", { name: "Real colour" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-colour", "line");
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
  await page.addInitScript(() => window.localStorage.setItem("pa.sim.tour:resonance-tube", "1"));
  await page.goto(SIM);
  await expect(page.getByText("Your device asks for reduced motion")).toBeVisible();
  await show(page, "Change");
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(page.getByRole("status").filter({ hasText: "The tube booms" })).toBeVisible();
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
  await context.setOffline(true);
  await page.reload();
  await show(page, "Change");
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(page.getByRole("status").filter({ hasText: "The tube booms" })).toBeVisible();
  await context.setOffline(false);
});
