import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { openSim } from "./sims";
import { BUILD_ORDER, cell, LAB, onToMeasure, pastIntro, put, results } from "./walk";

/*
 * The site by keyboard alone. Every press here takes its own button away, or used to leave focus
 * out of sight: after each one the keyboard must still be somewhere, in sight, with a ring.
 */

/** Press a button as the keyboard does. */
async function press(page: Page, name: string | RegExp) {
  const button = page
    .getByRole("button", typeof name === "string" ? { name, exact: true } : { name })
    .first();
  // Off until what it waits for is saved (every part taken from the shelf): Enter would do nothing.
  await expect(button).toBeEnabled();
  await button.focus();
  await page.keyboard.press("Enter");
}

/** Focus is on something, on the screen, that shows it. */
async function expectFocusSeen(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return "nowhere";
        const r = el.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= innerHeight || r.width === 0) return "out of sight";
        const s = getComputedStyle(el);
        const ringed =
          (s.outlineStyle !== "none" && s.outlineWidth !== "0px") || s.boxShadow !== "none";
        return ringed ? "seen" : `no ring on ${el.tagName} ${el.className}`;
      }),
    )
    .toBe("seen");
}

test("finishing a step hands the keyboard to the next one", async ({ page }) => {
  // Three steps of the lab, pressed through one after another.
  test.setTimeout(60_000);
  await page.goto(LAB);
  await press(page, "Not now");
  await expectFocusSeen(page);
  for (const part of ["try", "parts", "plan"]) {
    await press(page, "Next");
    await expect(page.locator("[data-introduction]")).toHaveAttribute("data-introduction", part);
  }
  await press(page, "Start building");
  await expect(page.getByText("Step 2 of 8 · Build")).toBeVisible();
  // From the last part of the Introduction to Build.
  await expectFocusSeen(page);
  await page.goto(LAB);
  for (const part of ["base", "rod", "clamp", "cork", "thread", "bob", "watch"])
    await page.locator(`button[data-shelf="${part}"]`).click();
  await press(page, "Continue to building");
  await expectFocusSeen(page);
  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  await press(page, "Finish building");
  await expect(page.getByText("Step 3 of 8 · Measure")).toBeVisible();
  await expectFocusSeen(page);
  await press(page, "Skip the practice");
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
  await expectFocusSeen(page);
});

test("the table's editor and its rows give focus back to the table", async ({ page }) => {
  await page.goto(LAB);
  await pastIntro(page);
  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  await page.getByRole("button", { name: "Finish building" }).click();
  await onToMeasure(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await press(page, "Finish measuring");
  await expectFocusSeen(page);
  await results(page).getByRole("button", { name: "Standard" }).click();
  await expect(cell(page, 1, "t₁/s")).toHaveValue(/\d/);

  const heading = results(page).locator("th[data-column] button").first();
  await heading.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("form", { name: "Change column" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(heading).toBeFocused();

  const add = results(page).locator('[data-add="measured"]');
  await add.focus();
  await page.keyboard.press("Enter");
  await press(page, "Cancel");
  await expect(add).toBeFocused();

  const remove = results(page).getByRole("button", { name: /^Remove row/ });
  const rows = await remove.count();
  await remove.last().focus();
  await page.keyboard.press("Enter");
  await expect(remove).toHaveCount(rows - 1);
  await expect(remove.last()).toBeFocused();
});

test("a simulation's Help takes focus as it opens, and Escape gives it back", async ({ page }) => {
  await openSim(page, "vibrating-string");
  const help = page.locator('[data-tour="help"]');
  await help.focus();
  await page.keyboard.press("Enter");
  const window = page.getByRole("dialog", { name: "Help" });
  await expect(window.getByRole("button").first()).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(window).toHaveCount(0);
  await expect(help).toBeFocused();
});

test("turning down a simulation's tour keeps the keyboard on the screen", async ({ page }) => {
  await page.goto(`${WEB}/simulations/resonance-tube`);
  await press(page, "Not now");
  await expectFocusSeen(page);
});

test("Escape closes the small-screen menu and goes back to its button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of [WEB, `${WEB}/experiments`]) {
    await page.goto(url);
    const menu = page.getByRole("button", { name: "Menu" });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();
  }
});

test("on the homepage nothing the keyboard reaches is hidden under the header", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "The wide header is the tall one");
  // No gliding, so each stop is where it ends up at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(WEB);
  await page.waitForTimeout(1500);
  const hidden: string[] = [];
  const back = async () => {
    await page.keyboard.press("Shift+Tab");
    return page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el.closest("header")) return undefined;
      const r = el.getBoundingClientRect();
      const header = document.querySelector("header > div")!.getBoundingClientRect();
      return r.top + Math.min(r.height, 24) / 2 < header.bottom - 8
        ? (el.getAttribute("aria-label") ?? el.textContent ?? "").slice(0, 40)
        : undefined;
    });
  };
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await page.locator("footer a").first().focus();
  for (let i = 0; i < 45; i++) {
    const under = await back();
    if (under) hidden.push(under);
  }
  expect(hidden).toEqual([]);
});

test("a bob pulled aside by the keyboard is let go when the keyboard leaves it", async ({
  page,
}) => {
  await page.goto(WEB);
  const demo = page.getByRole("figure").filter({ hasText: "Drag the bob" });
  await demo.scrollIntoViewIfNeeded();
  await expect(page.locator("figure[data-ready]")).toHaveCount(1);
  await demo.getByRole("slider").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  const bob = demo.locator('[data-part="bob"] circle').first();
  await page.keyboard.press("Tab");
  const at = await bob.getAttribute("cx");
  await expect.poll(() => bob.getAttribute("cx")).not.toBe(at);
});

test("a report's section gives focus back to its own Edit button", async ({ page }) => {
  await page.goto(`${LAB}/report`);
  await press(page, /^Edit Aim/);
  await expect(page.getByRole("textbox")).toBeFocused();
  await press(page, "Done");
  await expect(page.getByRole("button", { name: /^Edit Aim/ })).toBeFocused();
});
