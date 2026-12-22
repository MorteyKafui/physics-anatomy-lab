import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";
import { openSettings, settings } from "./room";

// The microinteractions taken from microinteractions.dev: the simulation's sliding tab line
// (Tab indicator), the lab's value sliders (Edge-aware tooltip) and the headers' plucked
// underline (Plucked underline). Each study's "What to observe", keyboard and reduced motion.

const SIM = `${WEB}/simulations/resonance-tube`;
const lineX = (page: import("@playwright/test").Page) =>
  page.locator(".sim-tab-line").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform));

test.describe("the simulation's tab line, on a phone", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "The panel's tabs are a phone's");
    await page.addInitScript(() => window.localStorage.setItem("pa.sim.tour:resonance-tube", "1"));
    await page.goto(SIM);
    await expect(page.locator(".sim-panel[data-ready]")).toBeAttached();
  });

  test("slides to the chosen tab, and the labels never move", async ({ page }) => {
    const tabs = page.getByRole("tablist", { name: "Panel" }).getByRole("tab");
    const lefts = () => tabs.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
    const before = await lefts();
    await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
    // The line ends under the chosen tab, as wide as it.
    await expect
      .poll(async () => {
        const m = await lineX(page);
        const box = await tabs.nth(2).boundingBox();
        const list = await page.locator(".sim-tabs").boundingBox();
        return Math.abs(m.e - (box!.x - list!.x)) < 1 && Math.abs(m.a - box!.width) < 1;
      })
      .toBe(true);
    // Turning bold moved nothing: its width was reserved.
    expect(await lefts()).toEqual(before);
    await expect(tabs.nth(2).locator(".sim-tab-label > span")).toHaveCSS("font-weight", "600");
  });

  test("Home and End move focus, selection and line at once", async ({ page }) => {
    const tabs = page.getByRole("tablist", { name: "Panel" }).getByRole("tab");
    await tabs.first().focus();
    await page.keyboard.press("End");
    await expect(tabs.last()).toBeFocused();
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
    // From the keyboard the line jumps: no transition is running.
    expect(await page.locator(".sim-tab-line").evaluate((el) => el.getAnimations().length)).toBe(0);
    await page.keyboard.press("Home");
    await expect(tabs.first()).toBeFocused();
    await expect(tabs.first()).toHaveAttribute("tabindex", "0");
    await expect(tabs.last()).toHaveAttribute("tabindex", "-1");
  });
});

test("with reduced motion the tab line has no transition", async ({ browser }) => {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 375, height: 812 },
  });
  const page = await context.newPage();
  await page.addInitScript(() => window.localStorage.setItem("pa.sim.tour:resonance-tube", "1"));
  await page.goto(SIM);
  await expect(page.locator(".sim-panel[data-ready]")).toBeAttached();
  const duration = await page
    .locator(".sim-tab-line")
    .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
  expect(duration).toBeLessThan(0.001);
  await context.close();
});

test("the lab's sound sliders show their value over the thumb, kept inside the panel", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "The sound settings are the same on a phone");
  await page.goto(`${WEB}/lab/simple-pendulum`);
  await openSettings(page);
  await settings(page).getByRole("switch", { name: "Sound" }).click();
  const voice = page.getByRole("slider", { name: "Coach voice" });
  await expect(voice).toBeVisible();
  const field = page.locator(".pa-value-slider").filter({ has: voice });
  const tip = field.locator(".pa-vs-tip");
  await expect(tip).toContainText("Coach voice");
  // The keys work on the native slider, and the label and its spoken value follow at once.
  await voice.focus();
  await page.keyboard.press("End");
  await expect(tip).toContainText("100%");
  await expect(voice).toHaveAttribute("aria-valuetext", "100%");
  // At the end the label stops at the edge while its arrow stays on the thumb.
  const box = (await field.boundingBox())!;
  const t = (await tip.boundingBox())!;
  expect(t.x + t.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
  const arrow = (await field.locator(".pa-vs-arrow").boundingBox())!;
  expect(arrow.x + arrow.width / 2).toBeGreaterThan(box.x + box.width - 24);
  await page.keyboard.press("Home");
  await expect(tip).toContainText("0%");
  // A 44px touch target.
  expect((await voice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("a header link's underline is plucked where the mouse enters, and rings out", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Below 1024px the links are in the menu");
  await page.goto(`${WEB}/experiments`);
  const about = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" });
  const box = (await about.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width * 0.32, box.y + box.height / 2 + 1);
  await expect(about).toHaveAttribute("data-plucked", "");
  await expect(about).toHaveAttribute("data-ringing", "");
  // A longer link rings longer: 13ms a pixel, from 400 to 1200ms.
  const ms = await about.evaluate((el) =>
    parseFloat(el.style.getPropertyValue("--pluck-duration")),
  );
  expect(ms).toBeGreaterThanOrEqual(400);
  expect(ms).toBeLessThanOrEqual(1200);
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await expect(about).not.toHaveAttribute("data-plucked", "");
  // The current page keeps its own line and has no string.
  const current = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Experiments" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current.locator(".pa-pluck-string")).toHaveCount(0);
});
