import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The lenses, on the shared simulation screen (ADRs 0049, 0061 and 0065).
const ID = "lenses";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** The picture on the screen, seen straight on: one drawing when sharp, one for each part of the lens. */
const letters = (page: Page) => page.locator(".le-in [data-picture] .le-lit");

test("the six things to find: sharp, half covered, bigger, none, a small opening, a diverging lens", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(page.locator("[data-watch]")).toContainText("13.3");
  // The button that would give the answer away is kept back.
  await expect(button(page, "Focus it for me")).toHaveCount(0);
  expect(await letters(page).count()).toBeGreaterThan(10);

  await type(page, "screen", "37.5");
  await expect(found(page, "sharp")).toContainText("upside down");
  await expect(letters(page)).toHaveCount(1);
  await expect(letters(page)).toHaveAttribute("transform", /scale\(-1\.5/);

  await button(page, "Cover or uncover half").click();
  await expect(found(page, "half")).toContainText("Neither");
  await expect(letters(page)).toHaveCount(1);
  await button(page, "Cover or uncover half").click();

  await type(page, "object", "22");
  await button(page, "Focus it for me").click();
  await expect(box(page, "screen")).toHaveValue("47.1");
  await expect(found(page, "bigger")).toContainText("2.1 times as tall");

  await type(page, "object", "12");
  await expect(found(page, "none")).toContainText("a magnifying glass");
  await button(page, "Focus it for me").click();
  await expect(said(page)).toHaveText(
    "With the slide this close, the light never meets on a screen.",
  );

  await type(page, "object", "25");
  await type(page, "opening", "0.5");
  await expect(found(page, "deep")).toContainText("only 1.6% gets through");

  await button(page, "Diverging").click();
  await page.waitForTimeout(500);
  await type(page, "object", "36");
  await expect(found(page, "thin")).toContainText("Neither");
});

test("each place of the slide has its button, its formula and what the picture is like", async ({
  page,
}) => {
  await openSim(page, ID);
  const happens = page.locator("[data-happens]");
  const lit = (name: string) => expect(button(page, name)).toHaveAttribute("aria-pressed", "true");
  await lit("Between F and 2F");
  await expect(happens).toContainText("1/v = 1/15 − 1/25 = 0.0267, so v = 37.5 cm");
  for (const [name, u, up, size] of [
    ["Beyond 2F", "34.5", "Upside down", "smaller"],
    ["At 2F", "30.0", "Upside down", "the same"],
    ["At F, the focus", "15.0", "none", "none"],
    ["Inside F", "9.0", "The right way up", "larger"],
    ["Between F and 2F", "22.5", "Upside down", "larger"],
  ] as const) {
    await button(page, name).click();
    await lit(name);
    await expect(box(page, "object")).toHaveValue(u);
    await expect(happens.locator('[data-row="up"]')).toContainText(up);
    await expect(happens.locator('[data-row="size"]')).toContainText(size);
    await expect(box(page, "screen")).toHaveValue("25.0");
  }
  // Reached by hand, a place is lit too.
  await type(page, "object", "30");
  await lit("At 2F");
});

test("a diverging lens: never on the screen, and its power is minus", async ({ page }) => {
  await openSim(page, ID);
  const happens = page.locator("[data-happens]");
  const glass = page.locator('[data-holder="lens"] [data-material="glass"]');
  const convex = await glass.innerHTML();
  await expect(happens).toContainText("P = 1 ÷ 0.15 = 6.7 D");
  await button(page, "Diverging").click();
  await expect(happens).toContainText("1/v = −1/15 − 1/25 = −0.1067, so v = −9.4 cm");
  await expect(happens).toContainText("P = 1 ÷ (−0.15) = −6.7 D");
  await expect(happens.locator('[data-row="up"]')).toContainText("The right way up");
  expect(await glass.innerHTML()).not.toBe(convex);
  // The place of the slide is kept, and so is the shape of the lens.
  await button(page, "Inside F").click();
  await expect(box(page, "object")).toHaveValue("9.0");
  await expect(button(page, "Diverging")).toHaveAttribute("aria-pressed", "true");
  await expect(happens.locator('[data-row="size"]')).toContainText("smaller");
});

test("three rays: from the letter's top, level, straight through, and by the focus", async ({
  page,
}) => {
  await openSim(page, ID, "?u=30&f=-15&s=25&open=4&half=0");
  const rays = page.locator("[data-side] .le-ray");
  await expect(rays).toHaveCount(10);
  await tool(page, "Three rays").click();
  await expect(rays).toHaveCount(3);
  // Each is traced back to the picture, and the last is shown heading for the far focus.
  await expect(page.locator("[data-side] .le-back")).toHaveCount(4);
  await button(page, "Converging").click();
  await expect(rays).toHaveCount(3);
  await expect(page.locator("[data-side] .le-back")).toHaveCount(0);
});

test("an unmarked lens is worked out with the bench, and nothing on screen gives it away", async ({
  page,
}) => {
  test.setTimeout(60_000);
  // The first of the unmarked lenses: 9 cm. Then, for another go, not the same one.
  await page.addInitScript(() => (Math.random = () => 0));
  await openSim(page, ID, "?u=22&f=15&s=25&open=4&half=0");
  await more(page, "puzzles");
  await page.locator('[data-start="unmarked"]').click();
  const puzzle = page.locator('[data-puzzle="unmarked"]');
  await expect(puzzle.getByRole("heading")).toBeFocused();
  // It can be read at once, clear of the stage, and its answer has room for a number.
  await expect(puzzle.getByRole("heading")).toBeInViewport();
  // The page scrolls there smoothly, so it is asked again until it has arrived.
  if (page.viewportSize()!.width < 860)
    await expect
      .poll(async () => {
        const stage = (await page.locator(".sim-stage").boundingBox())!;
        return (await puzzle.boundingBox())!.y - (stage.y + stage.height);
      })
      .toBeGreaterThanOrEqual(0);
  expect((await puzzle.getByRole("textbox").boundingBox())!.width).toBeGreaterThan(80);
  for (const gone of [
    "[data-happens]",
    '[data-control="cases"]',
    '[data-control="focal"]',
    '[data-more="readings"]',
    '[data-more="walk"]',
    ".sim-graph svg",
    ".le-in [data-side]",
    ".le-stage .le-ray",
    "[data-readout]",
  ])
    await expect(page.locator(gone), gone).toHaveCount(0);
  await expect(button(page, "Share link")).toHaveCount(0);
  expect(page.url()).toContain("f=15");

  const answer = puzzle.getByRole("textbox");
  const check = puzzle.getByRole("button", { name: "Check" });
  const told = puzzle.locator("[data-puzzle-said]");
  await check.click();
  await expect(told).toHaveText("Type a number first.");
  await answer.fill("15");
  await check.click();
  await expect(told).toContainText("Not yet: it is not 15.0 cm. Move the screen");
  await answer.fill("14");
  await answer.press("Enter");
  await expect(told).toContainText("read two distances");

  // As a visitor would: sharp at 12.9 cm with the slide at 30 cm, so 30 × 12.9 ÷ 42.9 = 9.0.
  await type(page, "screen", "12.9");
  await expect(page.locator("[data-watch]")).toContainText("0.1");
  await answer.fill("9.0");
  await check.click();
  await expect(told).toContainText("Yes: 9.0 cm.");
  await expect(page.locator("[data-happens]")).toContainText("P = 1 ÷ 0.09 = 11.1 D");
  await expect(page.locator(".sim-graph svg")).toBeVisible();
  expect(page.url()).toContain("f=15");

  await puzzle.getByRole("button", { name: "Another one" }).click();
  await expect(page.locator("[data-happens]")).toHaveCount(0);
  await puzzle.getByRole("button", { name: "Show me" }).click();
  await expect(told).toContainText("It is 11.0 cm.");
  await puzzle.getByRole("button", { name: "Back to exploring" }).click();
  // The visitor's own set-up is back, and "Try this" has found nothing meanwhile.
  await expect(box(page, "object")).toHaveValue("22.0");
  await expect(button(page, "15 cm")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".sim-try")).toContainText("0 of 6 found");
});

test("a guess is made first, then the bench shows it", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="nearer"]').click();
  const puzzle = page.locator('[data-puzzle="nearer"]');
  await expect(box(page, "object")).toHaveValue("30.0");
  // One under another, each on the whole width of the card.
  const all = await puzzle.locator(".sim-guess button").all();
  const boxes = await Promise.all(all.map(async (b) => (await b.boundingBox())!));
  expect(new Set(boxes.map((b) => Math.round(b.x))).size).toBe(1);
  await puzzle.getByRole("button", { name: "Stay the same size" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Not this time");
  await expect(box(page, "screen")).toHaveValue("47.1");
  await puzzle.getByRole("button", { name: "Back to exploring" }).click();
  await expect(box(page, "object")).toHaveValue("25.0");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?u=30&f=10&s=20&open=2&half=1");
  await more(page, "readings");
  await expect(reading(page, "image")).toHaveText("15.0 cm");
  await expect(reading(page, "times")).toHaveText("0.50");
  await expect(reading(page, "height")).toHaveText("0.8 cm");
  await expect(reading(page, "light")).toHaveText("13%");
  await expect(reading(page, "kind")).toHaveText("Blurred: the light has met and spread again");
  await expect(readout(page)).toHaveText("u = 30.0 cm, v = 15.0 cm");
  await openSim(page, ID, "?u=999&f=cat&s=-4&open=77");
  await expect(box(page, "object")).toHaveValue("40.0");
  await expect(box(page, "screen")).toHaveValue("8.0");
  await expect(box(page, "opening")).toHaveValue("4.0");
});

test("the lamp and the screen slide along the bench, dragged or by the arrow keys", async ({
  page,
}) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^Lenses\./ });
  await bench.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "screen")).toHaveValue("25.1");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(box(page, "screen")).toHaveValue("24.1");
  await page.keyboard.press("End");
  await expect(bench).toHaveAttribute("aria-valuetext", "Screen 50.0 centimetres from the lens");
  await page.keyboard.press("Space");
  await expect(said(page)).toHaveText("A card covers the top half of the lens.");

  const at = (await bench.boundingBox())!;
  const drag = async (from: number, to: number) => {
    await page.mouse.move(at.x + at.width * from, at.y + at.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(at.x + at.width * to, at.y + at.height * 0.5, { steps: 4 });
    await page.mouse.up();
  };
  await drag(0.75, 0.6);
  expect(Number(await box(page, "screen").inputValue())).toBeLessThan(40);
  await expect(box(page, "object")).toHaveValue("25.0");
  await drag(0.3, 0.2);
  expect(Number(await box(page, "object").inputValue())).toBeGreaterThan(30);
});

test("Follow the rays shows the light from the side, moving until it is paused", async ({
  page,
}) => {
  await openSim(page, ID, "?u=10");
  const side = page.locator("[data-side]");
  // Light that never meets is traced back to where it seems to come from.
  await expect(side.locator(".le-back")).toHaveCount(10);
  await expect(side.locator(".le-image[data-unreal]")).toHaveCount(1);
  const state = () =>
    side
      .locator(".le-ray path")
      .first()
      .evaluate((el) => getComputedStyle(el).animationPlayState);
  expect(await state()).toBe("running");
  await button(page, "Pause").click();
  expect(await state()).toBe("paused");
  await tool(page, "Follow the rays").click();
  await expect(side).toHaveCount(0);
  await expect(letters(page).first()).toBeAttached();
});

test("with motion reduced the rays are drawn still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  const name = await page
    .locator("[data-side] .le-ray path")
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(name).toBe("none");
});

test("each graph is drawn, and one without a picture has no point where the picture is", async ({
  page,
}) => {
  await openSim(page, ID);
  for (const name of ["Where it is", "Straight line"]) {
    await button(page, name).click();
    await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  }
  await type(page, "object", "12");
  await expect(page.locator(".sim-graph .now")).toHaveCount(0);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("the side view's words stay inside it, whichever lens and place", async ({ page }) => {
  for (const [f, u] of [
    ["-10", "40"],
    ["-15", "9"],
    ["15", "9"],
    ["20", "12"],
    ["15", "20"],
  ]) {
    await openSim(page, ID, `?u=${u}&f=${f}&s=25&open=4&half=0`);
    await expect(page.locator(".le-in [data-side] text").first()).toBeVisible();
    const out = await page.locator(".le-in").evaluate((box) => {
      const b = box.getBoundingClientRect();
      return [...box.querySelectorAll("[data-side] text")]
        .filter((t) => {
          const r = t.getBoundingClientRect();
          return r.left < b.left - 0.5 || r.right > b.right + 0.5;
        })
        .map((t) => t.textContent);
    });
    expect(out, `f = ${f}, u = ${u}`).toEqual([]);
  }
});

test("on a phone the bench and what the screen shows are both in view", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".le-svg")).toBeInViewport();
  await expect(page.getByText("What the screen shows")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("after one visit it works with no connection", async ({ page, context }) => {
  test.setTimeout(90_000);
  await openSim(page, ID);
  await onDevice(page, ID);
  await context.setOffline(true);
  await page.reload();
  await type(page, "screen", "37.5");
  await expect(found(page, "sharp")).toBeVisible();
  // A puzzle's card loads only when one is started, so it must have been kept too.
  await more(page, "puzzles");
  await page.locator('[data-start="nearer"]').click();
  await expect(page.locator('[data-puzzle="nearer"]')).toBeVisible();
  await context.setOffline(false);
});
