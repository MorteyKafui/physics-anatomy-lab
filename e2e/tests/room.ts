import { expect, type Page } from "@playwright/test";

/** The lab's room (LabRoom board): the settings window, the experiment shelf and the bench. */

export const settings = (page: Page) => page.getByRole("dialog", { name: "Lab settings" });
export const shelf = (page: Page) => page.getByRole("dialog", { name: "Choose an experiment" });

export async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Lab settings" }).click();
  // Its code loads the first time it is opened.
  await expect(settings(page)).toBeVisible({ timeout: 15_000 });
}
/** Close the window that is open. With the page's clock stopped, its closing is stepped through. */
export async function closeWindow(page: Page) {
  await page.keyboard.press("Escape");
  await expect(async () => {
    await page.clock.runFor(50).catch(() => undefined);
    expect(await page.getByRole("dialog").count()).toBe(0);
  }).toPass({ timeout: 5000 });
}

export type Help = "Auto" | "Check my work" | "On my own";
/** Choose the help level in the settings window, as a student does. */
export async function setHelp(page: Page, level: Help) {
  await openSettings(page);
  const choice = settings(page).getByRole("radio", { name: new RegExp(`^${level}`) });
  // The card is the label: the radio itself is there for the keyboard and a screen reader.
  await settings(page).getByRole("radiogroup").getByText(level, { exact: true }).click();
  await expect(choice).toBeChecked();
  await closeWindow(page);
}
/** Turn one of the settings' switches on or off. */
export async function setSwitch(page: Page, name: "Sound" | "Uncertainties" | "Labels", on = true) {
  await openSettings(page);
  const s = settings(page).getByRole("switch", { name });
  if ((await s.getAttribute("aria-checked")) !== String(on)) await s.click();
  await expect(s).toHaveAttribute("aria-checked", String(on));
  await closeWindow(page);
}

/**
 * At Measure the bench is whole, at 100%, as large as the stage lets it be, and nothing is laid
 * over the apparatus but the close-ups in the empty corner.
 */
export async function expectWholeBench(page: Page) {
  const tick = (ms: number) => page.clock.runFor(ms).catch(() => page.waitForTimeout(ms));
  await tick(600);
  const view = page.locator("[data-zoom]").first();
  await expect(view).toHaveAttribute("data-zoom", "1.00");
  if (page.viewportSize()!.width < 768) return;
  const { stage, bench } = await view.evaluate((el) => {
    const s = el.getBoundingClientRect();
    const b = el.querySelector("[style*='--bench-shape']")!.getBoundingClientRect();
    return { stage: s, bench: b };
  });
  // Inside the stage, and touching it one way: it could not be drawn larger and stay whole.
  expect(bench.width).toBeLessThanOrEqual(stage.width + 1);
  expect(bench.height).toBeLessThanOrEqual(stage.height + 1);
  expect(Math.max(bench.width / stage.width, bench.height / stage.height)).toBeGreaterThan(0.98);
}

/**
 * Through the Introduction to Build, as a student goes: its four parts, one after another. An exam
 * shows the question alone, so it has one.
 */
export async function throughIntroduction(page: Page) {
  const guide = page.locator("[data-introduction]");
  await expect(guide).toBeVisible();
  if ((await guide.getAttribute("data-introduction")) !== "exam")
    for (const part of ["try", "parts", "plan"]) {
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await expect(guide).toHaveAttribute("data-introduction", part);
    }
  await page.getByRole("button", { name: "Start building" }).click();
  await expect(page.getByText("Step 2 of 8 · Build")).toBeVisible();
}

/**
 * From Build's shelf to its bench, in any experiment: take each thing the coach lights, then go on.
 */
export async function takeWhatIsLit(page: Page) {
  const lit = page.locator('[data-shelf][aria-current="step"]');
  await expect(page.locator("[data-shelf]").first()).toBeVisible();
  const start = page.getByRole("button", {
    name: /^(Continue to building|Start wiring|Start setting up)$/,
  });
  while (await start.isDisabled()) {
    const name = await lit.getAttribute("data-shelf");
    await lit.click();
    await expect(page.locator(`[data-shelf="${name}"]`)).not.toHaveAttribute(
      "aria-current",
      "step",
    );
  }
  await start.click();
  await expect(page.getByRole("toolbar", { name: "Playback" })).toBeVisible();
}
