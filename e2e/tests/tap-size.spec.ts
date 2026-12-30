import { expect, test, type Locator } from "@playwright/test";

import { WEB } from "../playwright.config";
import { openSim } from "./sims";
import { LAB } from "./walk";

/* On a phone the switches that stand side by side are as tall as a fingertip, 44 px. */
test.skip(({ isMobile }) => !isMobile, "A mouse needs less");

async function tall(buttons: Locator) {
  await expect(buttons.first()).toBeVisible();
  for (const b of await buttons.all())
    expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
}

test("a graph's names are", async ({ page }) => {
  for (const id of ["ac-circuit", "collisions", "capacitor"]) {
    await openSim(page, id);
    await tall(page.locator(".sim-graph-head .sim-seg button"));
    // And the graph under them is still tall enough to read.
    expect((await page.locator(".sim-graph-plot").boundingBox())!.height).toBeGreaterThan(100);
  }
});

test("the report's are, and it says only what is true of it", async ({ page }) => {
  await page.goto(`${LAB}/report`);
  await tall(page.getByRole("button", { name: /^(WASSCE|University|Colour|Black and white)$/ }));
  // The Introduction to the Report: the same eight the lab counts.
  await expect(page.getByText("Step 8 of 8", { exact: true })).toBeVisible();
  // There are no classes and no school logos (ADR 0050).
  await expect(page.getByText(/school's logo/)).toHaveCount(0);
  await page.goto(`${WEB}/lab/simple-pendulum/check`);
  await tall(page.getByRole("button", { name: /^(Colour|Black and white)$/ }));
});
