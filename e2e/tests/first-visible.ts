import type { Locator } from "@playwright/test";

/**
 * What a beginner looks for: the first of these buttons that is on screen, can be pressed and is
 * not pressed already, or none.
 *
 * Each is judged in one look at the page. Asking Playwright one question after another (is it
 * visible? is it enabled?) waits, for as long as the test may run, on a button that went away
 * between the two, as a step's buttons do when the step moves on.
 */
export async function firstVisible(candidates: readonly Locator[]): Promise<Locator | undefined> {
  for (const c of candidates) {
    const ready = await c.evaluateAll(([el]) => {
      if (!el || el.matches(":disabled") || el.getAttribute("aria-disabled") === "true")
        return false;
      const { width, height } = el.getBoundingClientRect();
      return (
        width > 0 &&
        height > 0 &&
        getComputedStyle(el).visibility === "visible" &&
        el.getAttribute("aria-pressed") !== "true"
      );
    });
    if (ready) return c.first();
  }
  return undefined;
}

/**
 * Press what was just found. It can go away between the look and the press, as the step moves on;
 * then there is nothing to press, and the beginner looks again. One that is there and cannot be
 * pressed is a fault.
 */
export async function press(button: Locator) {
  try {
    await button.click({ timeout: 15_000 });
  } catch (e) {
    if (await button.isVisible()) throw e;
  }
}
