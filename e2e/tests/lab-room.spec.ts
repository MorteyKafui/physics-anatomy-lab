// The lab's room (design/mockups/redesign/lab, ADR 0055): one top bar, the settings window, the
// experiment shelf, and the bench that fills the stage. The same in every experiment.
import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { serious } from "./ohms-walk";
import { closeWindow, expectWholeBench, openSettings, setSwitch, settings, shelf } from "./room";
import { LAB, pastIntro, toMeasure } from "./walk";

// One test opens all six labs, so these get longer than the default 30 s.
test.describe.configure({ timeout: 90_000 });

/** From A to Z, "The" not counted, whatever their topics. */
const EXPERIMENTS = [
  ["converging-lens", "The converging lens"],
  ["converging-lens-pins", "The converging lens: two pins"],
  ["method-of-mixtures", "The method of mixtures"],
  ["method-of-mixtures-solid", "Mixtures: a hot solid"],
  ["ohms-law", "Ohm's law and the potentiometer"],
  ["simple-pendulum", "Simple pendulum"],
] as const;

const nameButton = (page: Page) =>
  page.getByRole("heading", { level: 1 }).getByRole("button", { name: "Simple pendulum" });
const cards = (page: Page) =>
  shelf(page).getByRole("list", { name: "Choose an experiment" }).getByRole("link");

test("the experiment's name opens the shelf: every experiment, its picture, and how far you are", async ({
  page,
}) => {
  await page.goto(LAB);
  await pastIntro(page);
  await nameButton(page).click();
  await expect(cards(page)).toHaveCount(EXPERIMENTS.length);
  for (const [i, [id, name]] of EXPERIMENTS.entries()) {
    await expect(cards(page).nth(i)).toContainText(name);
    await expect(cards(page).nth(i)).toHaveAttribute("href", `/lab/${id}`);
    await expect(cards(page).nth(i).locator("svg .iso, svg.iso").first()).toBeAttached();
  }
  // The one that is open is the last of its list, from A to Z.
  await expect(cards(page).last()).toHaveAttribute("aria-current", "page");
  await expect(cards(page).last()).toContainText("Step 2 of 8 · Build");
  await expect(cards(page).first()).toContainText("Not started");
  expect(await serious(page)).toEqual([]);
});

test("the shelf is searched and filtered by topic, and opens the lab that is chosen", async ({
  page,
}) => {
  await page.goto(LAB);
  await page.getByRole("button", { name: "Experiments", exact: true }).click();
  await shelf(page).getByRole("button", { name: "Light" }).click();
  await expect(cards(page)).toHaveCount(2);
  await shelf(page).getByRole("button", { name: "All" }).click();
  const search = shelf(page).getByRole("searchbox", { name: "Search experiments" });
  await search.fill("zzz");
  await expect(cards(page)).toHaveCount(0);
  await expect(shelf(page).getByText("No experiment matches “zzz”.")).toBeVisible();
  await search.fill("potentiometer");
  await expect(cards(page)).toHaveCount(1);
  await cards(page).first().click();
  await expect(page).toHaveURL(`${WEB}/lab/ohms-law`);
  await expect(page.getByText("Step 1 of 8 · Introduction")).toBeVisible();
});

test("the settings open from the cog, work from the keyboard, and give the focus back", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "Keyboard use is for desktop");
  await page.goto(LAB);
  const cog = page.getByRole("button", { name: "Lab settings" });
  await cog.focus();
  await page.keyboard.press("Enter");
  await expect(settings(page)).toBeVisible();
  expect(await serious(page)).toEqual([]);
  await settings(page).getByRole("radio", { name: /^Auto/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(settings(page).getByRole("radio", { name: /^Check my work/ })).toBeChecked();
  await closeWindow(page);
  await expect(cog).toBeFocused();
});

test("Share copies the experiment's link and says so for a moment", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: WEB });
  await page.goto(`${WEB}/lab/converging-lens`);
  await openSettings(page);
  await page.getByRole("button", { name: "Share link" }).click();
  await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    `${WEB}/lab/converging-lens`,
  );
  await expect(page.getByRole("button", { name: "Share link" })).toBeVisible({ timeout: 5000 });
});

test("with no clipboard, Share shows the link in a field, selected", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  });
  await page.goto(LAB);
  await openSettings(page);
  await page.getByRole("button", { name: "Share link" }).click();
  const field = page.getByRole("textbox", { name: "Link to this experiment" });
  await expect(field).toHaveValue(LAB);
  await expect(field).toHaveAttribute("readonly", "");
  await expect(field).toBeFocused();
  expect(
    await field.evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!),
  ).toBe(LAB.length);
});

test("no lab mentions a step that is not built, and all eight steps are in the bar", async ({
  page,
}) => {
  for (const [id] of EXPERIMENTS) {
    await page.goto(`${WEB}/lab/${id}`);
    await expect(page.getByRole("navigation", { name: "Stages" })).toBeVisible();
    const text = await page.locator("body").innerText();
    expect(text, id).not.toMatch(/built (next|later)|Phase 1/);
  }
  await page.goto(LAB);
  const bar = page.getByRole("navigation", { name: "Stages" });
  const names = "Introduction, Build, Measure, Tabulate, Plot, Analyse, Your notes, Report";
  await expect(bar.getByRole("button")).toHaveCount(8);
  for (const [i, name] of names.split(", ").entries())
    await expect(bar.getByRole("button").nth(i)).toHaveAccessibleName(
      `${String(i + 1).padStart(2, "0")} ${name}`,
    );
});

test("the bench is whole at Measure, and putting the guide away gives it the screen", async ({
  page,
}, info) => {
  await toMeasure(page);
  await expectWholeBench(page);
  test.skip(info.project.name === "phone", "On a phone the guide is under the bench");
  const stage = page.locator('[data-tour="bench"]');
  const before = (await stage.boundingBox())!;
  // One bar above the bench, and nothing under it.
  expect(before.y).toBeLessThanOrEqual(58);
  expect(before.y + before.height).toBeGreaterThan(page.viewportSize()!.height - 2);
  await page.getByRole("button", { name: "Hide the guide" }).click();
  expect((await stage.boundingBox())!.width).toBeGreaterThan(before.width + 300);
  await page.getByRole("button", { name: "Show the guide" }).click();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
});

test("a press on the bob counts a pass, and with sound on the count stands beside it", async ({
  page,
}) => {
  await toMeasure(page);
  await expect(page.locator("[data-count-aloud]")).toHaveCount(0);
  await setSwitch(page, "Sound");
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(4200);
  await expect(page.locator("[data-count-aloud]")).toContainText(/[1-9]\s*of 20/);
  await page.getByRole("button", { name: "Count a pass" }).click();
  await expect(page.getByText(/^1 of 20$/)).toBeVisible();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.locator("[data-count-aloud]")).toHaveCount(0);
  // Nothing to count now: gone from the bob, or off in a phone's guide.
  const count = page.getByRole("button", { name: "Count a pass" });
  if (page.viewportSize()!.width < 768) await expect(count).toBeDisabled();
  else await expect(count).toHaveCount(0);
});

test("a length is typed, stepped or swept with the slider", async ({ page }) => {
  await toMeasure(page);
  const box = page.getByRole("textbox", { name: "Length l, read on the metre rule" });
  const slider = page.getByRole("slider", { name: "Length l, read on the metre rule, slider" });
  await box.fill("55,5 cm");
  await box.press("Enter");
  await expect(slider).toHaveValue("55.5");
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box).toHaveValue("55.6");
});

test("the pendulum's first step shows the stand to build, not an empty bench", async ({ page }) => {
  await page.goto(LAB);
  await pastIntro(page);
  await expect(page.getByRole("heading", { name: "Set up the pendulum" })).toBeVisible();
  // The finished stand, drawn faintly over the bench as the target, until Build is done.
  const target = page.locator("[data-bench-target] svg");
  await expect(target).toBeVisible();
  expect((await target.boundingBox())!.height).toBeGreaterThan(100);
});
