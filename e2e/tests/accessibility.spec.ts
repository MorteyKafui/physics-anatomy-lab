import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";
import { goToStep, withFinished } from "./finished";
import { SIMS } from "./sims";

// Every page we ship. Add each new route here when it is built.
const pages = [
  { name: "landing", url: WEB },
  { name: "terms of use", url: `${WEB}/terms` },
  { name: "privacy policy", url: `${WEB}/privacy` },
  { name: "experiments", url: `${WEB}/experiments` },
  { name: "an experiment page", url: `${WEB}/experiments/ohms-law` },
  { name: "the team", url: `${WEB}/about` },
  { name: "partners", url: `${WEB}/partners` },
  { name: "contribute", url: `${WEB}/contribute` },
  { name: "donate", url: `${WEB}/donate` },
  { name: "simulations", url: `${WEB}/simulations` },
  { name: "exam mode", url: `${WEB}/exam` },
  { name: "a missing page", url: `${WEB}/nothing-here` },
  ...SIMS.map((s) => ({ name: `the ${s.name} simulation`, url: `${WEB}/simulations/${s.id}` })),
];

/**
 * Every issue axe finds, whatever its level, by its rules for WCAG 2.2 AA and for good practice. The
 * audit of 26 December 2026 cleared the last of them (docs/explanation/accessibility.md).
 */
async function issues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`,
  );
}

for (const { name, url } of pages) {
  test(`${name} has no accessibility issues`, async ({ page }) => {
    await page.goto(url);
    expect(await issues(page)).toEqual([]);
  });
}

const STEPS = [
  "Introduction",
  "Build",
  "Measure",
  "Tabulate",
  "Plot",
  "Analyse",
  "Your notes",
  "Report",
];

for (const id of ["simple-pendulum", "ohms-law"])
  test(`${id}: no step or page of the lab has accessibility issues`, async ({ page }) => {
    test.setTimeout(120_000);
    await withFinished(page, id);
    await page.goto(`${WEB}/lab/${id}`);
    for (const step of STEPS) {
      await goToStep(page, step);
      // The step has slid in, and its panel has loaded.
      await page.waitForTimeout(700);
      expect(await issues(page), step).toEqual([]);
    }
    for (const sub of ["report", "notebook", "review", "fix", "check", "sheets", "exam"]) {
      await page.goto(`${WEB}/lab/${id}/${sub}`);
      await expect(page.locator("h1").first()).toBeAttached();
      await page.waitForTimeout(700);
      expect(await issues(page), sub).toEqual([]);
    }
  });

test("every page fits a screen 320 px wide, as one zoomed to 400% does", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const { name, url } of pages) {
    await page.goto(url);
    // Polled: a simulation's loader is wider for a moment.
    const over = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await expect.poll(over, { message: name }).toBeLessThanOrEqual(0);
  }
});
