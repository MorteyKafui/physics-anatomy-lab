import {
  resonantLength,
  sonometerWireById,
  tensionFromLoad,
  waveSpeed,
  wireLinearDensity,
} from "@pa/physics";
import { expect, test, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";

// The vibrating string on the shared simulation screen (Simulation.dc.html, ADR 0049). Every
// number the test expects comes from the model, as the screen's do.
const SIM = `${WEB}/simulations/vibrating-string`;
const wire = sonometerWireById("steel-30")!;
const speed = (load: number) =>
  waveSpeed(tensionFromLoad(load, 9.80665, 0.005)!, wireLinearDensity(wire))!;
const cm = (m: number) => (Math.round(m * 1000) / 10).toFixed(1);

const reading = (page: Page, id: string) => page.locator(`[data-reading="${id}"]`);
const desktop = (name: string) => name === "desktop";

/** On a phone the panel is a bottom sheet: open the tab that holds a section. */
async function show(page: Page, tab: "Change" | "See" | "Readings" | "Try this" | "Why") {
  const tabs = page.getByRole("tablist", { name: "Panel" });
  // On a phone the tabs come with the page's script: wait for them rather than race it.
  if (page.viewportSize()!.width > 640) return;
  await expect(tabs).toBeVisible();
  const button = tabs.getByRole("tab", { name: tab, exact: true });
  // Pressing the open tab folds the sheet away, so press it only when it is not open.
  if ((await button.getAttribute("aria-selected")) !== "true") await button.click();
}

test.beforeEach(async ({ page }) => {
  // The first-run tour has its own tests (simulation-tour.spec.ts); here it has been seen.
  await page.addInitScript(() => window.localStorage.setItem("pa.sim.tour:vibrating-string", "1"));
  await page.goto(SIM);
  await expect(page.getByRole("heading", { level: 1, name: /Vibrating string/ })).toBeVisible();
});

test("opens on the board's set-up, every reading from the model", async ({ page }) => {
  await show(page, "Readings");
  const v = speed(2.5);
  await expect(reading(page, "speed")).toHaveText(`${v.toFixed(1)} m/s`);
  await expect(reading(page, "f1")).toHaveText(`${(v / 0.78).toFixed(1)} Hz`);
  await expect(reading(page, "lambda")).toHaveText("0.780 m");
  await expect(reading(page, "match")).toHaveText("In resonance: the rider jumps");
  await expect(page.locator("[data-readout]")).toHaveText("l 39.0 cm · resonance, n = 1");
});

test("striking the fork at resonance throws the rider off", async ({ page }) => {
  await show(page, "Change");
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(page.getByRole("status").filter({ hasText: "The rider is thrown off" })).toHaveText(
    "The rider is thrown off: resonance at l = 39.0 cm with the 256 Hz fork.",
  );
});

test("the 512 Hz fork needs half the length, and the prompt says so", async ({ page }) => {
  await show(page, "Change");
  await page
    .getByRole("group", { name: "Tuning fork" })
    .getByRole("button", { name: "512" })
    .click();
  const l = cm(resonantLength(512, speed(2.5), 1)!);
  const box = page.getByRole("textbox", { name: "Length between the bridges, l, in centimetres" });
  await box.fill(l);
  await box.press("Enter");
  await show(page, "Try this");
  const prompt = page.locator('[data-prompt="fork512"]');
  await expect(prompt).toContainText("You found it.");
  await expect(prompt).toContainText(`At l = ${l} cm the wire's lowest note is 512 Hz.`);
});

test("four times the load doubles the note", async ({ page }) => {
  await show(page, "Change");
  const load = page.getByRole("textbox", { name: "Load on the hanger, M, in kilograms" });
  await load.fill("1");
  await load.press("Enter");
  await load.fill("4");
  await load.press("Enter");
  await show(page, "Try this");
  await expect(page.locator('[data-prompt="load4"]')).toContainText("The note went up 2.00 times");
});

test("the ± buttons, the slider's keys and the apparatus's keys move the bridge", async ({
  page,
}) => {
  await show(page, "Change");
  const value = page.locator('[data-control="length"] output');
  await page.getByRole("button", { name: "More by 0.1 cm" }).click();
  await expect(value).toHaveText("39.1 cm");
  await page.getByRole("button", { name: "Less by 1 cm" }).click();
  await expect(value).toHaveText("38.1 cm");
  const slider = page.getByRole("slider", { name: "Length between the bridges, l" });
  await slider.focus();
  await slider.press("Shift+ArrowRight");
  await expect(value).toHaveText("39.1 cm");
  const apparatus = page.getByRole("slider", { name: /^Sonometer/ });
  await apparatus.focus();
  await apparatus.press("ArrowLeft");
  await expect(value).toHaveText("39.0 cm");
  await apparatus.press("Shift+ArrowRight");
  await expect(value).toHaveText("40.0 cm");
  await expect(page).toHaveURL(/l=40\.0/);
});

test("a share link opens on its set-up; nonsense in it is refused", async ({ page }) => {
  await page.goto(`${SIM}?load=4.0&l=55.5&wire=steel-32&fork=384`);
  await show(page, "Change");
  await expect(page.locator('[data-control="load"] output')).toHaveText("4.00 kg");
  await expect(page.locator('[data-control="length"] output')).toHaveText("55.5 cm");
  await expect(page.getByRole("button", { name: "32 SWG" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.goto(`${SIM}?load=99&l=-4&wire=lead&fork=1`);
  await show(page, "Change");
  await expect(page.locator('[data-control="load"] output')).toHaveText("5.00 kg");
  await expect(page.locator('[data-control="length"] output')).toHaveText("10.0 cm");
  await expect(page.getByRole("button", { name: "30 SWG" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("reset goes back to the starting set-up", async ({ page }) => {
  await show(page, "Change");
  await page.getByRole("button", { name: "More by 1 kg" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.locator('[data-control="load"] output')).toHaveText("2.50 kg");
});

test("the layers and the legend pick out the hidden physics and the parts", async ({ page }) => {
  await show(page, "See");
  await page.getByRole("checkbox", { name: "Labels on the parts" }).check();
  await expect(page.locator(".sn-overlay .sn-letter")).toHaveCount(9);
  const part = page.getByRole("button", { name: "C Movable bridge" });
  await part.click();
  await expect(part).toHaveAttribute("aria-pressed", "true");
  // Both drawings (the still one and the moving parts over it) dim everything but the part.
  await expect(page.locator("svg.sn-svg[data-pick='mover']")).toHaveCount(2);
});

test("time runs at real time, a hundredth or a thousandth, and pauses", async ({ page }) => {
  const time = page.getByRole("group", { name: "Time" });
  await expect(time.getByRole("button", { name: "1/1000" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await time.getByRole("button", { name: "Real time" }).click();
  await expect(time.getByRole("button", { name: "Real time" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await time.getByRole("button", { name: "Pause" }).click();
  await expect(time.getByRole("button", { name: "Play" })).toBeVisible();
});

test("a snapshot downloads a picture of the apparatus", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "The download is the same on a phone");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Snapshot" }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^vibrating-string-.*\.png$/);
});

test("on a phone the panel is a bottom sheet with tabs, and the notice can be put away", async ({
  page,
}, info) => {
  test.skip(desktop(info.project.name), "Phone only");
  const tabs = page.getByRole("tablist", { name: "Panel" });
  await expect(tabs.getByRole("tab")).toHaveText(["Change", "See", "Readings", "Try this", "Why"]);
  await tabs.getByRole("tab", { name: "Readings" }).click();
  await expect(reading(page, "speed")).toBeVisible();
  await expect(page.getByText("Load on the hanger, M")).toBeHidden();
  await page.getByRole("button", { name: "Got it" }).click();
  await page.reload();
  await expect(page.getByText("A bigger screen shows more")).toHaveCount(0);
  // Nothing on the page is wider than the phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("with reduced motion the apparatus is drawn still", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(() => window.localStorage.setItem("pa.sim.tour:vibrating-string", "1"));
  await page.goto(SIM);
  await expect(page.getByText("Your device asks for reduced motion")).toBeVisible();
  await page.getByRole("button", { name: "Strike the fork" }).click();
  // The still frame shows the rider already off at resonance.
  await expect(
    page.getByRole("status").filter({ hasText: "The rider is thrown off" }),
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
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "The rider is thrown off" }),
  ).toBeVisible();
  await context.setOffline(false);
});
