import { expect, test, type Locator, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { takeWhatIsLit, throughIntroduction } from "./room";
import { serious } from "./ohms-walk";

/**
 * The lab's icon buttons say what they are and do (the redesign plan's tips), in every experiment:
 * they come from the shared frame, so a new experiment has them too.
 */

const EXPERIMENTS = [
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
] as const;

const tip = (page: Page) => page.locator("[data-tip]");

/** The lab with the bench being built on the stage, and every tool of its dock. */
async function openLab(page: Page, id: string) {
  await page.goto(`${WEB}/lab/${id}`);
  await throughIntroduction(page);
  await takeWhatIsLit(page);
  await expect(page.getByRole("toolbar", { name: "Playback" })).toBeVisible();
}

/** Words and their background as drawn, as the WCAG contrast ratio. */
const contrast = (of: Locator) =>
  of.evaluate((el) => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const luminance = (colour: string) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = colour;
      canvas.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const { color, backgroundColor } = getComputedStyle(el);
    const [hi, lo] = [luminance(color), luminance(backgroundColor)].sort((a, b) => b - a);
    return (hi! + 0.05) / (lo! + 0.05);
  });

test.describe("tips", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === "phone", "Tips are for a pointer or a keyboard");
  });

  for (const id of EXPERIMENTS)
    test(`${id}: every icon in the rail, the bar and the dock says what it does`, async ({
      page,
    }) => {
      await openLab(page, id);
      const buttons = page
        .getByRole("navigation", { name: "App" })
        .locator("a, button")
        .or(page.getByRole("toolbar", { name: "Playback" }).locator("button"))
        .or(page.locator('[data-tour="camera"], a[aria-label="Exam mode"]'));
      const n = await buttons.count();
      expect(n).toBeGreaterThanOrEqual(11);
      for (let i = 0; i < n; i++) {
        const button = buttons.nth(i);
        const name = (await button.getAttribute("aria-label"))!;
        await button.hover();
        // Its name first, then a line on what it does.
        await expect(tip(page)).toContainText(name);
        await expect(tip(page).locator("> span")).toHaveCount(2);
        await page.mouse.move(400, 700);
        await expect(tip(page)).toHaveCount(0);
      }
    });

  test("a tip opens from the keyboard, closes on Escape, and gives the shortcut key", async ({
    page,
  }) => {
    await openLab(page, "simple-pendulum");
    const magnifier = page.getByRole("button", { name: "Magnifier" });
    await page.getByRole("button", { name: "Labels", exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(magnifier).toBeFocused();
    await expect(tip(page)).toContainText("Look closely at a scale.");
    await expect(tip(page).locator("kbd")).toHaveText("M");
    expect(await serious(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(tip(page)).toHaveCount(0);
  });
});

test("the logo in the rail goes home, and stands in for the Home icon", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "The rail is on a wide screen");
  await openLab(page, "simple-pendulum");
  const home = page
    .getByRole("navigation", { name: "App" })
    .getByRole("link", { name: "Home", exact: true });
  await expect(home).toHaveCount(1);
  // The first thing drawn in the rail is the logo: press it where it is.
  const logo = page.getByRole("navigation", { name: "App" }).locator("svg").first();
  const box = (await logo.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(`${WEB}/`);
});

test("a tool that is on can be read with the pointer over it", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "There is no pointer on a phone");
  await openLab(page, "simple-pendulum");
  const labels = page.getByRole("button", { name: "Labels", exact: true });
  await labels.click();
  await expect(labels).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("figure", { name: "Key" })).toContainText("Split cork");
  await labels.hover();
  // Once its colours have settled.
  await expect.poll(() => contrast(labels), { intervals: [400, 200] }).toBeGreaterThanOrEqual(4.5);
  await page.waitForTimeout(300);
  expect(await contrast(labels)).toBeGreaterThanOrEqual(4.5);
});
