import { expect, test, type Page } from "@playwright/test";

import { setSwitch } from "./room";
import { BUILD_ORDER, LAB, put, toBuild } from "./walk";

// The weight and the sounds of the bench (ADR 0063), in the real lab: a part's shadow comes with the
// part, and putting it on the bench is heard, but only when the student has turned sound on.

/** Counts the sounds the page starts, without listening to them. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { started: number };
    w.started = 0;
    for (const Node of [OscillatorNode, AudioBufferSourceNode]) {
      const start = Node.prototype.start;
      Node.prototype.start = function (this: never, ...args: number[]) {
        w.started += 1;
        return start.apply(this, args as never);
      };
    }
  });
  return () => page.evaluate(() => (window as unknown as { started: number }).started);
}

test("a part brings its shadow, and is heard only with sound on", async ({ page }) => {
  const heard = await listen(page);
  await page.goto(LAB);
  await toBuild(page);
  // The bench itself, not the faint picture behind it of what is being built.
  const bench = page.getByRole("img", { name: /^On the bench/ });
  const shadow = (part: string) => bench.locator(`[data-shadow="${part}"]`);
  await expect(shadow("base")).toHaveCount(0);

  const [first, second] = BUILD_ORDER;
  await put(page, first![0], first![1]);
  await expect(shadow("base")).toBeAttached();
  await expect(shadow("rod")).toHaveCount(0);
  expect(await heard()).toBe(0);

  await setSwitch(page, "Sound");
  await put(page, second![0], second![1]);
  await expect(shadow("rod")).toBeAttached();
  expect(await heard()).toBeGreaterThan(0);
});
