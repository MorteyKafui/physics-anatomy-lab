import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";
import { expectWholeBench } from "./room";
import { openSim, SIMS } from "./sims";

/*
 * Between a phone and a computer. At 820 px, an iPad held upright, the lab's bench was cut in half
 * beside the guide, simulations scrolled sideways, and the tour's offer lay over the controls.
 */

test.skip(({ isMobile }) => isMobile, "It sets its own sizes");

const LABS = [
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
];

for (const width of [768, 820, 1023])
  test(`every lab shows its whole bench and all its steps, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1100 });
    for (const lab of LABS) {
      await page.goto(`${WEB}/lab/${lab}`);
      await expect(page.locator("[style*='--bench-shape'] svg").first()).toBeVisible();
      await expectWholeBench(page);
      await expect(page.getByText(/^Slide (the|along the) bench$/)).toHaveCount(0);
      const steps = page.getByRole("navigation", { name: "Stages" });
      expect(await steps.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    }
  });

test("where the bench does slide, its slider is clear of the zoom buttons", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 600 });
  await page.goto(`${WEB}/lab/ohms-law`);
  const slider = await page.locator("[data-workspace-slider]").boundingBox();
  const zoom = await page.locator("[data-viewport-controls]").first().boundingBox();
  expect(slider!.y + slider!.height).toBeLessThanOrEqual(zoom!.y);
});

for (const [width, height] of [
  [844, 390],
  [820, 1180],
  [1000, 800],
  [1280, 800],
] as const)
  test(`no simulation scrolls sideways or hides its graph's reading, ${width} px wide`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    for (const { id } of SIMS) {
      await page.goto(`${WEB}/simulations/${id}`);
      await expect(page.locator(".sim-bench .iso-stage svg").first()).toBeAttached();
      const out = await page.evaluate(() => {
        const read = document.querySelector("[data-readout]")?.getBoundingClientRect();
        const graph = document.querySelector(".sim-graph")!.getBoundingClientRect();
        return {
          page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          reading: read ? Math.max(0, Math.round(read.right - graph.right)) : 0,
        };
      });
      expect(out, id).toEqual({ page: 0, reading: 0 });
    }
  });

for (const [width, height] of [
  [820, 1180],
  [1280, 720],
  [1366, 768],
] as const)
  test(`five energy bars fit under a header of two rows, ${width} x ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openSim(page, "mass-on-a-spring");
    await page.getByRole("button", { name: "Energy", exact: true }).click();
    await page.getByRole("button", { name: "Bars", exact: true }).click();
    const last = await page.locator('[data-bars="energy"] [data-line="4"]').boundingBox();
    const plot = await page.locator(".sim-graph-plot").boundingBox();
    expect(last!.y + last!.height).toBeLessThanOrEqual(plot!.y + plot!.height);
  });

for (const [width, height] of [
  [390, 844],
  [820, 1180],
  [1440, 900],
] as const)
  test(`the tour's offer lies over nothing, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`${WEB}/simulations/electric-field`);
    const offer = page.getByRole("region", { name: "A tour of the simulation screen" });
    await expect(offer).toHaveCount(1);
    const covered = await offer.evaluate((el) => {
      const a = el.getBoundingClientRect();
      return [...document.querySelectorAll("button, input, h1, h2, p, svg")]
        .filter((x) => !el.contains(x) && !x.contains(el) && x.checkVisibility())
        .filter((x) => {
          const b = x.getBoundingClientRect();
          return (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
          );
        })
        .map((x) => x.textContent?.slice(0, 40));
    });
    expect(covered).toEqual([]);
  });

for (const [width, height] of [
  [360, 740],
  [390, 844],
  [820, 1180],
  [1440, 900],
] as const)
  test(`no tool lies over a key or the zoom, ${width} px wide`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    for (const { id } of SIMS) {
      await openSim(page, id);
      const covered = await page.evaluate(() => {
        const seen = (s: string) =>
          [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0);
        // Drawn beside the apparatus: what each colour stands for (.ac-key, .is-key and the rest).
        return seen('.sim-inside [class$="-key"] li, .sim-view > [data-viewport-controls] button')
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return seen(".sim-tray button").some((b) => {
              const t = b.getBoundingClientRect();
              return (
                Math.min(t.right, r.right) - Math.max(t.left, r.left) > 0 &&
                Math.min(t.bottom, r.bottom) - Math.max(t.top, r.top) > 0
              );
            });
          })
          .map((e) => e.textContent);
      });
      expect(covered, id).toEqual([]);
    }
  });
