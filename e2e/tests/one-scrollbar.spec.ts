import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { plotToConclude, tabulateToPlot, toTabulate } from "./walk";

// On a computer a lab, an exam and a simulation fill the screen, and only their panels scroll. A
// panel's hidden label, placed on the page instead of in the panel, once gave the page a second
// scrollbar on short screens, and let the whole lab slide.
test.describe.configure({ timeout: 90_000 });
test.use({ viewport: { width: 1024, height: 640 } });
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "On a phone the page itself scrolls");
});

const onlyPanelsScroll = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
      ),
    )
    .toBe(0);

const EXPERIMENTS = [
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
];

for (const id of EXPERIMENTS)
  test(`${id}: the page has no scrollbar of its own, in the lab and its exam`, async ({ page }) => {
    await page.goto(`${WEB}/lab/${id}`);
    await expect(page.getByText("Why it matters")).toBeVisible();
    await onlyPanelsScroll(page);

    await page.goto(`${WEB}/lab/${id}/exam`);
    await page.getByRole("button", { name: "Start the clock" }).click();
    await expect(page.getByRole("timer", { name: "Exam clock" })).toBeVisible();
    await onlyPanelsScroll(page);
    // On a screen this narrow the question waits behind its button.
    await page.getByRole("button", { name: "Question", exact: true }).click();
    await expect(page.getByRole("region", { name: "Question", exact: true })).toBeVisible();
    await onlyPanelsScroll(page);
    await page
      .getByRole("navigation", { name: "Stages" })
      .getByRole("button", { name: /Part \(b\)$/ })
      .click();
    await expect(page.getByRole("textbox", { name: "Precaution 1" })).toBeVisible();
    await onlyPanelsScroll(page);
  });

for (const id of ["vibrating-string", "resonance-tube", "helmholtz-resonator"])
  test(`${id}: the page has no scrollbar of its own`, async ({ page }) => {
    await page.goto(`${WEB}/simulations/${id}`);
    await expect(page.getByText("Try this", { exact: true })).toBeVisible();
    await onlyPanelsScroll(page);
  });

test("nor does any step from Measure to Your notes", async ({ page }) => {
  await toTabulate(page);
  await onlyPanelsScroll(page);
  await tabulateToPlot(page);
  await onlyPanelsScroll(page);
  await plotToConclude(page);
  await onlyPanelsScroll(page);
});
