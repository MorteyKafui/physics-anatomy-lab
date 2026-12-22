import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";

/**
 * The Introduction (ADR 0057): the first step of every experiment, in four short parts beside its
 * own bench. What each one says and works out is held in apps/web/test/introduction.test.ts.
 */

const EXPERIMENTS = [
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
] as const;

const guide = (page: Page) => page.locator("[data-introduction]");
const next = (page: Page) => page.getByRole("button", { name: "Next", exact: true });
const reading = (page: Page, id: string) =>
  page.locator(`[data-intro-reading="${id}"] dd`).textContent();

const serious = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
};

for (const id of EXPERIMENTS)
  test(`${id}: four parts, each accessible, then Build`, async ({ page }) => {
    await page.goto(`${WEB}/lab/${id}`);
    await expect(page.getByText("Step 1 of 8 · Introduction")).toBeVisible();
    await expect(guide(page)).toHaveAttribute("data-introduction", "ask");
    await expect(page.getByText("Why it matters")).toBeVisible();
    // Its own bench is on the stage from the start.
    await expect(page.locator('[data-tour="bench"] svg.iso').first()).toBeVisible();
    expect(await serious(page)).toEqual([]);

    await next(page).click();
    await expect(guide(page)).toHaveAttribute("data-introduction", "try");
    // The new part's heading has the focus, so a screen reader reads on from there.
    await expect(guide(page).locator("[data-intro-title]")).toBeFocused();
    expect(await serious(page)).toEqual([]);

    await next(page).click();
    await expect(page.getByRole("heading", { name: "What is on your bench" })).toBeVisible();
    // Every part can be chosen, and the one chosen is lit on the bench.
    const parts = page.getByRole("group", { name: "Parts", exact: true }).getByRole("button");
    const n = await parts.count();
    for (let i = 0; i < n; i++) {
      await parts.nth(i).click();
      await expect(parts.nth(i)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator('[data-tour="bench"] [data-lit]').first()).toBeAttached();
    }
    await page.getByRole("button", { name: "Taken apart" }).click();
    await page.getByText("How an exam diagram draws it").click();
    expect(await serious(page)).toEqual([]);

    await next(page).click();
    await expect(page.getByRole("heading", { name: "What you will do" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sit it as an exam" })).toHaveAttribute(
      "href",
      `/lab/${id}/exam`,
    );
    expect(await serious(page)).toEqual([]);
    await page.getByRole("button", { name: "Start building" }).click();
    await expect(page.getByText("Step 2 of 8 · Build")).toBeVisible();
  });

test("the thread's length is typed or slid, and the time for a swing follows", async ({ page }) => {
  await page.goto(`${WEB}/lab/simple-pendulum`);
  await next(page).click();
  const box = page.getByRole("textbox", { name: "Length of the thread, l" });
  await box.fill("25");
  await box.press("Enter");
  await expect(page.locator('[data-intro-reading="period"]')).toContainText("1.00");
  await box.fill("100");
  await box.press("Enter");
  await expect(page.locator('[data-intro-reading="period"]')).toContainText("2.01");
});

test("the hot water is poured, the thermometer climbs and stops, and it can be done again", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(`${WEB}/lab/method-of-mixtures`);
  await next(page).click();
  await expect(page.locator("[data-intro-note]")).toHaveAttribute("data-intro-note", "before");
  const cold = await reading(page, "thermometer");
  await page.getByRole("button", { name: "Pour the hot water in" }).click();
  await page.clock.runFor(2_000);
  await expect(page.locator("[data-intro-note]")).toHaveAttribute("data-intro-note", "rising");
  await page.clock.runFor(30_000);
  await expect(page.locator("[data-intro-note]")).toHaveAttribute("data-intro-note", "settled");
  expect(Number.parseFloat((await reading(page, "thermometer"))!)).toBeGreaterThan(
    Number.parseFloat(cold!) + 10,
  );
  await page.getByRole("button", { name: "Empty it and start again" }).click();
  await expect(page.locator("[data-intro-note]")).toHaveAttribute("data-intro-note", "before");
});

for (const [id, run] of [
  ["method-of-mixtures", "Pour the hot water in"],
  ["method-of-mixtures-solid", "Lower the block in"],
] as const)
  test(`${id}: a frame that began before the press does not turn the clock back`, async ({
    page,
  }) => {
    // Browsers date a frame from when it began, so the first one after a press can be older than it.
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      let first = true;
      window.requestAnimationFrame = (f) =>
        raf((t) => {
          const early = first && (window as unknown as { early_?: boolean }).early_;
          if (early) first = false;
          f(early ? t - 60 : t);
        });
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${WEB}/lab/${id}`);
    await next(page).click();
    const press = page.getByRole("button", { name: run });
    await expect(press).toBeVisible();
    await page.evaluate(() => ((window as unknown as { early_: boolean }).early_ = true));
    await press.click();
    await expect(page.locator("[data-intro-note]")).toHaveAttribute("data-intro-note", "rising");
    await page.waitForTimeout(500);
    await expect(page.locator("[data-intro-note]")).toHaveAttribute("data-intro-note", "rising");
    expect(errors).toEqual([]);
  });

test("a reopened lab opens on the part the student had reached", async ({ page }) => {
  await page.goto(`${WEB}/lab/ohms-law`);
  await next(page).click();
  await next(page).click();
  await expect(guide(page)).toHaveAttribute("data-introduction", "parts");
  await page.reload();
  await expect(guide(page)).toHaveAttribute("data-introduction", "parts");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(guide(page)).toHaveAttribute("data-introduction", "try");
});

test("a part is chosen by pressing it on the bench too", async ({ page }) => {
  await page.goto(`${WEB}/lab/simple-pendulum`);
  await next(page).click();
  await next(page).click();
  await expect(guide(page)).toHaveAttribute("data-introduction", "parts");
  // The stopwatch is drawn in several pieces, one over another: press the middle of it.
  const watch = page.locator('[data-tour="bench"] [data-part="watch"]').first();
  await watch.scrollIntoViewIfNeeded();
  const box = (await watch.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByRole("button", { name: "Stopwatch" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("an exam shows the question alone", async ({ page }) => {
  await page.goto(`${WEB}/lab/simple-pendulum/exam`);
  await page.getByRole("button", { name: "Start the clock" }).click();
  await expect(guide(page)).toHaveAttribute("data-introduction", "exam");
  await expect(page.getByRole("heading", { name: "How long is a swing?" })).toBeVisible();
  await expect(page.getByText("Why it matters")).toHaveCount(0);
  await expect(next(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Start building" }).click();
  await expect(page.getByText("Step 2 of 8 · Build")).toBeVisible();
});

test("a bench where nothing moves is drawn once, not sixty times a second", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { frames_: number };
    w.frames_ = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => {
      w.frames_ += 1;
      return raf(f);
    };
  });
  const asked = () => page.evaluate(() => (window as unknown as { frames_: number }).frames_);
  const inASecond = async () => {
    const before = await asked();
    await page.waitForTimeout(1_000);
    return (await asked()) - before;
  };
  for (const id of ["ohms-law", "converging-lens", "method-of-mixtures"]) {
    await page.goto(`${WEB}/lab/${id}`);
    await expect(guide(page)).toBeVisible();
    await expect.poll(inASecond, { message: id }).toBeLessThan(5);
  }
});
