import { expect, type Page } from "@playwright/test";

/**
 * Right and wrong on the bench (GoodBadLabels board): at Measure the coach lists each precaution's
 * right way beside its wrong way, each with its number, and a numbered pin marks its part on the
 * bench; Hide the labels takes them away and Show brings them back. The
 * coach says why Measure is tricky.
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
  // On a phone the bench slides sideways, and a pin shows while its part is in sight. The coach
  // slides it too, to what comes next, so it is looked along each time.
  const everyPin = async () => {
    const strip = page.locator("[data-workspace]").first();
    if (page.viewportSize()!.width < 768 && (await strip.count()))
      await expect(async () => {
        for (const at of [0, 0.25, 0.5, 0.75, 1]) {
          await strip.evaluate(
            (el, k) =>
              el.scrollTo({ left: k * (el.scrollWidth - el.clientWidth), behavior: "instant" }),
            at,
          );
          await tick(600);
          if ((await page.locator("[data-label-pin]").count()) === n) return;
        }
        throw new Error("no place on the strip shows every pin");
      }).toPass({ timeout: 15_000 });
    await expect(page.locator("[data-label-pin]")).toHaveCount(n);
  };
  await everyPin();

  const bar = page.getByRole("navigation", { name: "Stages" });
  await expect(bar.locator("[aria-current=step]")).toHaveAccessibleName(/^03 Measure( Done)?$/);
  await expect(page.getByRole("region", { name: "Tricky: Measure" })).toBeVisible();

  await cards.getByRole("button", { name: "Hide the labels" }).click();
  await tick(300);
  await expect(page.locator("[data-label-pin]")).toHaveCount(0);
  await cards.getByRole("button", { name: "Show the labels" }).click();
  await tick(600);
  await everyPin();
}
