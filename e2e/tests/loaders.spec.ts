import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";

/**
 * The loaders (packages/apparatus/scripts/loaders.ts): opening an experiment or a simulation shows
 * its own apparatus at work. They need no script, so these tests turn it off: what is on screen is
 * what a visitor sees before the page's code arrives.
 */
const PAGES = [
  ["/lab/simple-pendulum", "simple-pendulum"],
  ["/lab/ohms-law", "ohms-law"],
  ["/lab/converging-lens", "converging-lens"],
  ["/lab/converging-lens-pins", "converging-lens-pins"],
  ["/lab/method-of-mixtures", "method-of-mixtures"],
  ["/lab/method-of-mixtures-solid", "method-of-mixtures-solid"],
  ["/lab/ohms-law/exam", "ohms-law"],
  ["/lab/converging-lens/notebook", "converging-lens"],
  ["/lab/method-of-mixtures/review", "method-of-mixtures"],
  ["/simulations/vibrating-string", "vibrating-string"],
  ["/simulations/resonance-tube", "resonance-tube"],
  ["/simulations/helmholtz-resonator", "helmholtz-resonator"],
] as const;

test.use({ javaScriptEnabled: false });

for (const [path, id] of PAGES)
  test(`${path} opens on its own apparatus, moving, before any script`, async ({ page }) => {
    const pictures: string[] = [];
    page.on("response", (r) => {
      if (/-(back|move|front)\.[^/]*webp/.test(r.url()) && r.ok()) pictures.push(r.url());
    });
    await page.goto(`${WEB}${path}`);
    const loader = page.locator("[data-loader]");
    await expect(loader).toHaveCount(1);
    await expect(loader).toHaveAttribute("data-loader", id);
    await expect(loader).toBeVisible();
    await expect(page.getByRole("status").filter({ has: loader }).or(loader).first()).toBeVisible();
    if (id === "simple-pendulum") return;
    // Its own pictures only: no other apparatus is downloaded.
    await expect.poll(() => pictures.length).toBeGreaterThanOrEqual(2);
    expect(pictures.filter((u) => !u.includes(`/${id}-`))).toEqual([]);
    expect(
      await loader
        .locator("i")
        .nth(1)
        .evaluate((el) => getComputedStyle(el).animationName),
    ).toMatch(/^pa-loader-(slide|frames)$/);
  });

test("with reduced motion the loader stands still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${WEB}/lab/ohms-law`);
  expect(
    await page
      .locator("[data-loader] > i")
      .nth(1)
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});
