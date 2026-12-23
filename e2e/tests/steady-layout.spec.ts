import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { continueToMeasure, DIAGRAM, wire } from "./ohms-walk";
import { throughIntroduction } from "./room";
import { openSim } from "./sims";
import { BUILD_ORDER, LAB, onToMeasure, pastIntro, put } from "./walk";

/*
 * Nothing moves by itself: not as a page loads on a slow connection, and not a button a student is
 * about to press. Each test here is a shift that was found and mended.
 */

/** Lighthouse's slow 4G, where a bench arrives seconds after the page it belongs to. */
const SLOW = {
  offline: false,
  latency: 300,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

/** The layout shifts nobody asked for, each with what moved. */
async function shiftsOnLoad(page: Page, url: string, arrived: string) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { shifts: string[] }).shifts = seen;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
        sources: { node?: Element }[];
      })[])
        if (!e.hadRecentInput && e.value > 0.001)
          seen.push(`${e.value.toFixed(4)} ${e.sources[0]?.node?.textContent?.slice(0, 40)}`);
    }).observe({ type: "layout-shift", buffered: true });
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", SLOW);
  await page.goto(url);
  await expect(page.locator(arrived).first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(500);
  return page.evaluate(() => (window as unknown as { shifts: string[] }).shifts);
}

for (const lab of ["ohms-law", "converging-lens", "method-of-mixtures"])
  test(`the ${lab} bench arrives on a slow connection and nothing under it moves`, async ({
    page,
  }) => {
    expect(await shiftsOnLoad(page, `${WEB}/lab/${lab}`, "[data-workspace]")).toEqual([]);
  });

for (const lab of ["simple-pendulum", "ohms-law"])
  test(`Fix the experiment keeps the ${lab} figure's place while it loads`, async ({ page }) => {
    expect(await shiftsOnLoad(page, `${WEB}/lab/${lab}/fix`, "figure svg")).toEqual([]);
  });

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** How far down its panel a control is, whatever the panel or the page has scrolled. */
const place = (page: Page, name: string) =>
  button(page, name).evaluate((el) => {
    const title = document.querySelector('aside [role="tabpanel"] h2')!;
    return Math.round(el.getBoundingClientRect().top - title.getBoundingClientRect().top);
  });

test("the stopwatch's button stays where it is when a timing is stopped and corrected", async ({
  page,
}) => {
  await page.goto(LAB);
  await pastIntro(page);
  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  await button(page, "Finish building").click();
  await onToMeasure(page);
  const before = await place(page, "Start");
  await button(page, "Start").click();
  expect(await place(page, "Stop")).toBe(before);
  await button(page, "Stop").click();
  // Stopped at once, so the coach says so: its card is there, and Start has not moved for it.
  await expect(page.locator("[data-bench-coach]")).toBeVisible();
  expect(await place(page, "Start")).toBe(before);
});

test("closing the key and pressing the jockey leave the reading's button where it was", async ({
  page,
}) => {
  await page.goto(`${WEB}/lab/ohms-law`);
  // A little wider than our letters, as another system draws them: a meter's warning then takes
  // three lines, not two.
  await page.addStyleTag({ content: "* { letter-spacing: 0.02em !important }" });
  await throughIntroduction(page);
  await wire(page, DIAGRAM);
  await button(page, "Finish building").click();
  await continueToMeasure(page);
  await expect(page.locator('[data-tour="readout"]')).toBeVisible();
  const before = await place(page, "Take this reading");
  await button(page, "Close the key").click();
  await expect(page.getByText("Key closed for")).toBeVisible();
  expect(await place(page, "Take this reading")).toBe(before);
  await button(page, "Press the jockey").click();
  await expect(button(page, "Lift the jockey")).toBeVisible();
  expect(await place(page, "Take this reading")).toBe(before);
});

test("what a simulation says never moves its controls", async ({ page }) => {
  await openSim(page, "resonance-tube");
  const top = () =>
    page.locator(".sim-controls").evaluate((el) => {
      const panel = el.closest(".sim-side")!;
      return Math.round(el.getBoundingClientRect().top - panel.getBoundingClientRect().top);
    });
  const before = await top();
  await page.locator(".sim-act").first().click();
  await expect(page.locator(".sim-said")).not.toBeEmpty();
  expect(await top()).toBe(before);
});

test("no experiment's page scrolls sideways on the narrowest phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const id of ["simple-pendulum", "ohms-law", "converging-lens-pins", "method-of-mixtures"]) {
    await page.goto(`${WEB}/experiments/${id}`);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over, id).toBe(0);
  }
});

test("a panel whose code did not arrive is asked for again", async ({ page }) => {
  // The first request for the settings window's code fails, as a dropped connection would.
  await page.goto(LAB);
  await expect(page.locator("[data-introduction]")).toBeVisible();
  let dropped = 0;
  await page.route("**/_next/static/chunks/**", (route) => {
    dropped += 1;
    return dropped <= 3 ? route.abort("connectionreset") : route.continue();
  });
  await button(page, "Lab settings").click();
  await expect(page.getByRole("dialog", { name: "Lab settings" })).toBeVisible({ timeout: 15_000 });
  expect(dropped).toBeGreaterThan(0);
});
