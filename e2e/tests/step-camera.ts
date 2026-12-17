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
