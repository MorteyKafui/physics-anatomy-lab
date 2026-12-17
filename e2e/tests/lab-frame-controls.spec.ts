import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";

/**
 * The shared lab frame's controls in the five practicals overhauled after the pendulum (Phase 8:
 * "Snapshots, reset, step back, pause and speed in every practical"): the camera and the notebook
 * it fills, and pause and speed where the bench runs in time. The pendulum's own are in
 * notebook.spec.ts and lab.spec.ts.
 */

const PRACTICALS = [
  { id: "ohms-law", title: "Ohm's law", clock: true },
  { id: "converging-lens", title: "converging lens", clock: false },
  { id: "converging-lens-pins", title: "two pins", clock: false },
  { id: "method-of-mixtures", title: "method of mixtures", clock: true },
  { id: "method-of-mixtures-solid", title: "hot solid", clock: true },
] as const;

/** From a fresh attempt's Question to Build, with any prediction. */
async function toBuild(page: Page, id: string) {
  await page.goto(`${WEB}/lab/${id}`);
  await expect(page.getByText("Step 1 of 10 · Question")).toBeVisible();
  await page.getByRole("button", { name: "Continue to Predict" }).click();
  await expect(page.getByText("Step 2 of 10 · Predict")).toBeVisible();
  // The first answer offered: a guess is enough here.
  const coach = page.getByRole("complementary", { name: "Coach" });
  await coach
    .getByRole("button")
    .filter({ hasNotText: /Read aloud|Continue/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Continue to Build" }).click();
  await expect(page.getByText("Step 3 of 10 · Build")).toBeVisible();
}

const camera = (page: Page) => page.getByRole("button", { name: "Take a snapshot" });
const taken = (page: Page, n: number) =>
  page.getByRole("status").filter({ hasText: `Fig. ${n} taken` });

for (const p of PRACTICALS) {
  test(`${p.id}: the camera takes a snapshot of the bench, and the notebook draws it`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await toBuild(page, p.id);
    await camera(page).click();
    await expect(taken(page, 1)).toBeVisible();
    // The notebook is this practical's, not the pendulum's.
    await page.goto(`${WEB}/lab/${p.id}/notebook`);
    const options = page.getByRole("listbox", { name: "Snapshots" }).getByRole("option");
    await expect(options).toHaveCount(1);
    const figure = page
      .getByRole("region", { name: "Snapshot preview" })
      .getByRole("img", { name: /^Fig\. 1\. Your snapshot of the bench/ });
    await expect(figure).toBeVisible();
    await expect(
      figure.getByText(new RegExp(`${p.title}.*version 1 · .* · seed \\d+`, "i")),
    ).toBeVisible();
    // The drawing is the practical's own Anatomy figure.
    await expect(figure.locator(".iso, svg svg").first()).toBeAttached();
  });

  test(`${p.id}: the rail's notebook is this practical's`, async ({ page }, info) => {
    test.skip(info.project.name === "phone", "The rail is on a wide screen");
    await page.goto(`${WEB}/lab/${p.id}`);
    await expect(page.getByRole("link", { name: "Notebook" })).toHaveAttribute(
      "href",
      `/lab/${p.id}/notebook`,
    );
  });

  test(`${p.id}: reset and step back${p.clock ? ", pause and speed, kept across a reload" : ""}`, async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "The playback bar is on a wide screen");
    await toBuild(page, p.id);
    const bar = page.getByRole("toolbar", { name: "Playback" });
    await expect(bar.getByRole("button", { name: "Reset the step" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "Step back" })).toBeEnabled();
    if (!p.clock) {
      // Nothing on the lens bench runs in time: no pause or speed to mislead.
      await expect(bar.getByRole("button", { name: "Pause" })).toHaveCount(0);
      return;
    }
    await bar.getByRole("button", { name: "Pause" }).click();
    await expect(bar.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await bar.getByRole("button", { name: "Playback speed 1×" }).click();
    await expect(bar.getByRole("button", { name: "Playback speed 2×" })).toBeVisible();
    await page.reload();
    await expect(page.getByText("Step 3 of 10 · Build")).toBeVisible();
    await expect(bar.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await expect(bar.getByRole("button", { name: "Playback speed 2×" })).toBeVisible();
    await bar.getByRole("button", { name: "Play", exact: true }).click();
    await expect(bar.getByRole("button", { name: "Pause" })).toBeVisible();
  });
}
