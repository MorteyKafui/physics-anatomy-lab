import { expect, type Page } from "@playwright/test";

/**
 * The step camera (StepCamera board): at Measure the bench view opens framed on the step's parts,
 * zoomed in and the rest dimmed, says what it shows, and Replay this step plays the move again;
 * with reduced motion it jumps.
 * Works with the page's clock installed or not.
 */
export async function expectMeasureFramed(page: Page, caption: RegExp) {
  // With the clock installed time moves only when told to; without it, it runs.
  const tick = (ms: number) => page.clock.runFor(ms).catch(() => page.waitForTimeout(ms));
  const view = page.locator("[data-camera]").first();
  await tick(1500);
  await expect(view).toHaveAttribute("data-frame", "measure");
  expect(Number(await view.locator("[data-zoom]").getAttribute("data-zoom"))).toBeGreaterThan(1);
  await expect(page.getByText(caption).first()).toBeVisible();

  await page.getByRole("button", { name: "Replay this step" }).click();
  await tick(100);
  await expect(view).toHaveAttribute("data-camera", "playing");
  await expect(page.getByText(/^Replaying step \d+: from the whole bench to /)).toBeVisible();
  await tick(1500);
  await expect(view).toHaveAttribute("data-camera", "idle");
  await expect(view).toHaveAttribute("data-frame", "measure");

  // With reduced motion the view jumps: Replay never plays a move.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Replay this step" }).click();
  for (let i = 0; i < 5; i++) {
    await tick(50);
    await expect(view).toHaveAttribute("data-camera", "idle");
  }
  await expect(view).toHaveAttribute("data-frame", "measure");
  await page.emulateMedia({ reducedMotion: null });
}

/**
 * Right and wrong on the bench (GoodBadLabels board): at Measure the coach lists each precaution's
 * right way beside its wrong way, each with its number, and a numbered pin marks its part on the
 * bench; Hide the labels takes them away and Show brings them back. The step strip shows Measure
 * as Tricky, the coach says why, and every step has a time.
 */
export async function expectBenchLabels(page: Page) {
  const tick = (ms: number) => page.clock.runFor(ms).catch(() => page.waitForTimeout(ms));
  const cards = page.getByRole("region", { name: "Right and wrong, on the bench" });
  await expect(cards).toBeVisible();
  const items = cards.getByRole("listitem");
  const n = await items.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    await expect(items.nth(i)).toContainText("Right:");
    await expect(items.nth(i)).toContainText("Wrong:");
  }
  await tick(600);
  await expect(page.locator("[data-label-pin]")).toHaveCount(n);

  const strip = page.getByRole("navigation", { name: "Stages" });
  await expect(strip.locator("[data-tricky-badge]").first()).toBeVisible();
  await expect(strip.locator("[aria-current=step] [data-tricky-badge]")).toHaveText("Tricky");
  await expect(strip.locator("[data-step-time]")).toHaveCount(
    await strip.locator("button").count(),
  );
  await expect(strip.locator("[aria-current=step] [data-step-time]")).toHaveText(/About \d+ min/);
  // The time and the badge describe the step; its name stays as short as it was.
  await expect(strip.locator("[aria-current=step]")).toHaveAccessibleName(/^05 Measure( Done)?$/);
  await expect(strip.locator("[aria-current=step]")).toHaveAccessibleDescription(
    /^About \d+ min Tricky$/,
  );
  await expect(page.getByRole("region", { name: "Tricky: Measure" })).toBeVisible();

  await cards.getByRole("button", { name: "Hide the labels" }).click();
  await tick(300);
  await expect(page.locator("[data-label-pin]")).toHaveCount(0);
  await cards.getByRole("button", { name: "Show the labels" }).click();
  await tick(600);
  await expect(page.locator("[data-label-pin]")).toHaveCount(n);
}
