import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { pickApparatus as pickLens, toBuild as toLensBuild } from "./lens-walk";
import { pastIntro } from "./walk";

/**
 * The switch between real colour and the line drawing, in the shared figure viewport (every lab
 * and the simulation screen). Its words name the view it switches to: "Line drawing" while the
 * figure is in real colour, "Real colour" while the line drawing shows.
 */

/** How the figure is drawn now: the contact shadow's colour is a real-colour material. */
const halo = (page: Page) =>
  page.evaluate(() => {
    const iso = document.querySelector(".iso");
    return iso ? getComputedStyle(iso).getPropertyValue("--anatomy-halo").trim() : "";
  });

async function flipsBothWays(page: Page) {
  const toLine = page.getByRole("button", { name: "Line drawing", exact: true });
  const toReal = page.getByRole("button", { name: "Real colour", exact: true });
  await expect(toLine).toBeVisible();
  await expect(toReal).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-colour", "line");
  const real = await halo(page);
  expect(real).toBe("#2a1d12");

  await toLine.click();
  // The figure is the line drawing, and the same button now offers real colour back.
  await expect(page.locator("html")).toHaveAttribute("data-colour", "line");
  await expect(toReal).toBeVisible();
  await expect(toLine).toHaveCount(0);
  await expect(toReal).not.toHaveAttribute("aria-pressed");
  expect(await halo(page)).not.toBe(real);

  // One press brings real colour back.
  await toReal.click();
  await expect(page.locator("html")).not.toHaveAttribute("data-colour", "line");
  await expect(toLine).toBeVisible();
  expect(await halo(page)).toBe(real);
}

test("the pendulum bench: the button names the view it switches to, both ways", async ({
  page,
}) => {
  await page.goto(`${WEB}/lab/simple-pendulum`);
  await pastIntro(page);
  await flipsBothWays(page);
});

test("the lens bench: the same switch, from the shared frame", async ({ page }) => {
  await toLensBuild(page, "screen");
  await pickLens(page, "screen");
  await flipsBothWays(page);
});

test("the simulation screen: the same switch", async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem("pa.sim.tour:vibrating-string", "1"));
  await page.goto(`${WEB}/simulations/vibrating-string`);
  await flipsBothWays(page);
});
