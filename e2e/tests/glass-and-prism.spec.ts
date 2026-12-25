import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// Glass block and prism, on the shared simulation screen (ADRs 0049, 0061 and 0065).
const ID = "glass-and-prism";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const choose = (page: Page, control: string, name: string) =>
  page.locator(`[data-control="${control}"]`).getByRole("button", { name, exact: true }).click();

test("the six things to find: straight on, sideways, trapped, colours, turned least, depth", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(page.locator("[data-watch]")).toContainText("25.1");
  await type(page, "angle", "0");
  await expect(found(page, "straight")).toContainText("Straight on");
  await type(page, "angle", "60");
  await expect(found(page, "aside")).toContainText("going the same way as before, at 60.0°");

  await button(page, "Change the block").click();
  await expect(said(page)).toContainText("A half round is on the paper");
  await expect(found(page, "trapped")).toContainText("Past 41.3°");
  await expect(page.locator("[data-watch]")).toContainText("0");
  await expect(page.locator('[data-angle="r"]')).toHaveCount(0);

  await choose(page, "shape", "Prism");
  await choose(page, "light", "White");
  await expect(found(page, "colours")).toContainText("Red and violet leave");
  await type(page, "angle", "49.5");
  await expect(found(page, "least")).toContainText("30.1° from the normal at each face");
  await choose(page, "shape", "Pin");
  await type(page, "angle", "0");
  await expect(found(page, "depth")).toContainText("It is 64 mm deep, but it looks");
});

test("the readings are the model's, and a share link opens on its set-up", async ({ page }) => {
  await openSim(page, ID, "?i=50&of=prism&light=white&in=flint");
  await more(page, "readings");
  await expect(reading(page, "index")).toHaveText("1.785");
  await expect(reading(page, "critical")).toHaveText("34.1°");
  await expect(reading(page, "shift")).toHaveText("only a block does this");
  await expect(readout(page)).toHaveText("Prism: i = 50.0°, r = 25.4°");
  await openSim(page, ID, "?i=999&of=cat&light=7&in=jelly");
  await expect(box(page, "angle")).toHaveValue("85.0");
  await expect(readout(page)).toContainText("Block:");
});

test("the ray box is turned by hand on either view, and by the keys", async ({ page }) => {
  await openSim(page, ID);
  const bench = page.getByRole("slider", { name: /^Glass block and prism\./ });
  await bench.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "angle")).toHaveValue("40.5");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(box(page, "angle")).toHaveValue("35.5");
  await page.keyboard.press("End");
  await expect(bench).toHaveAttribute("aria-valuetext", "Ray at 85.0 degrees from the normal");
  await page.keyboard.press("Space");
  await expect(said(page)).toContainText("A half round is on the paper");

  // From straight above: up and to the left by as much is 45 degrees.
  const view = (await page.locator(".gp-in").boundingBox())!;
  const middle = { x: view.x + view.width / 2, y: view.y + (36 + view.height - 66) / 2 };
  await page.mouse.move(middle.x - 60, middle.y - 90);
  await page.mouse.down();
  await page.mouse.move(middle.x - 70, middle.y - 70, { steps: 4 });
  await page.mouse.up();
  expect(Math.abs(Number(await box(page, "angle").inputValue()) - 45)).toBeLessThanOrEqual(1);
});

test("white light is one ray until the prism, and every colour after it", async ({ page }) => {
  await openSim(page, ID, "?i=60&of=prism&light=white");
  const colours = page.locator(".gp-in-colour");
  // White, and the colours from violet to red.
  await expect.poll(() => colours.count()).toBeGreaterThan(5);
  await choose(page, "shape", "Block");
  await expect(colours).toHaveCount(1);
  await tool(page, "Angles").click();
  await expect(page.locator("[data-angle]")).toHaveCount(0);
});

test("water round the block: a dish, less bending, and water in water disappears", async ({
  page,
}) => {
  await openSim(page, ID);
  const happens = page.locator(".sim-happens");
  await expect(happens).toContainText("so r = 25.1°");
  await expect(happens).toContainText("3.00 → 1.98 × 10⁸ m/s");
  await expect(page.locator("[data-dish]")).toHaveCount(0);
  await choose(page, "round", "Water");
  await expect(page.locator("[data-dish]")).toHaveCount(1);
  await expect(page.locator(".gp-water")).toHaveCount(1);
  await expect(happens).toContainText("so r = 34.4°");
  await choose(page, "material", "Water");
  await expect(happens).toContainText("The same on both sides");
  await expect(page.locator("[data-watch]")).toContainText("40.0");
  // Nobody looks at the pin from under water.
  await choose(page, "shape", "Pin");
  await expect(page.locator("[data-dish]")).toHaveCount(0);
  await expect(page.locator('[data-control="round"]')).toContainText("Always air here");
});

test("the pin seems nearer, and nearer still from the side; the eye is turned by hand", async ({
  page,
}) => {
  await openSim(page, ID, "?of=pin&i=0");
  const places = async () => {
    const [real, seems] = await Promise.all(
      ["real", "seems"].map((n) => page.locator(`.gp-in [data-pin="${n}"]`).getAttribute("cy")),
    );
    return [Number(real), Number(seems)] as const;
  };
  await expect(page.locator(".gp-in-depths")).toContainText("really 64 mm");
  const [real, straight] = await places();
  expect(straight).toBeLessThan(real);
  const view = (await page.locator(".gp-in").boundingBox())!;
  const middle = { x: view.x + view.width / 2, y: view.y + (36 + view.height - 66) / 2 };
  await page.mouse.move(middle.x - 10, middle.y - 90);
  await page.mouse.down();
  await page.mouse.move(middle.x - 90, middle.y - 60, { steps: 4 });
  await page.mouse.up();
  expect(Number(await box(page, "angle").inputValue())).toBeGreaterThan(20);
  const [, slanted] = await places();
  expect(slanted).toBeLessThan(straight);
  // Its words stay in the view, on a phone too.
  const out = await page.locator(".gp-in").evaluate((el) => {
    const b = el.getBoundingClientRect();
    return [...el.querySelectorAll("text")]
      .filter((x) => {
        const r = x.getBoundingClientRect();
        return r.left < b.left || r.right > b.right || r.bottom > b.bottom;
      })
      .map((x) => x.textContent);
  });
  expect(out).toEqual([]);
});

test("an unmarked block is named by its index, and nothing on screen gives it away", async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 0.9));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="unmarked"]').click();
  await expect(page.locator('[data-draw="block"]')).toHaveAttribute("data-material", "unmarked");
  await expect(page.locator('[data-control="material"]')).toHaveCount(0);
  await expect(page.locator(".sim-happens")).toHaveCount(0);
  await expect(page.locator(".sim-graph svg")).toHaveCount(0);
  await type(page, "angle", "60");
  await expect(page.locator("[data-watch]")).toContainText("29.");
  const r = Number.parseFloat((await page.locator("[data-watch]").textContent())!);
  const card = page.locator('[data-puzzle="unmarked"]');
  const answer = async (value: string) => {
    await card.locator("input").fill(value);
    await card.getByRole("button", { name: "Check" }).click();
  };
  await answer("1.1");
  await expect(card).toContainText("Read the two angles");
  await answer((Math.sin(Math.PI / 3) / Math.sin((r * Math.PI) / 180)).toFixed(2));
  await expect(card.locator("[data-right]")).toContainText("It is flint glass");
  await expect(page.locator('[data-control="material"]')).toBeVisible();
});

test("the waves move until they are paused, and are still with motion reduced", async ({
  page,
}) => {
  await openSim(page, ID);
  const style = (what: "animationPlayState" | "animationName") =>
    page
      .locator(".gp-in-ray")
      .first()
      .evaluate((el, w) => getComputedStyle(el)[w], what);
  expect(await style("animationPlayState")).toBe("running");
  await button(page, "Pause").click();
  expect(await style("animationPlayState")).toBe("paused");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".gp-in-ray").first()).toBeAttached();
  await expect.poll(() => style("animationName")).toBe("none");
});

test("each graph has the ray on it, until no light gets out", async ({ page }) => {
  await openSim(page, ID, "?i=30&of=half");
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  await type(page, "angle", "60");
  await expect(page.locator(".sim-graph .now")).toHaveCount(0);
  await button(page, "Straight line").click();
  await expect(page.locator(".sim-graph .now")).toHaveCount(0);
  await type(page, "angle", "20");
  await expect(page.locator(".sim-graph .now")).toHaveCount(1);
});

test("from a link, what is changed the moment the page appears stays changed", async ({ page }) => {
  // The link was read a moment after the page could be pressed, and put its own angle back.
  await page.addInitScript(() => {
    const seen = new MutationObserver(() => {
      if (!document.querySelector(".sim-bench .iso-stage svg")) return;
      seen.disconnect();
      const steps = document.querySelectorAll<HTMLElement>('[data-control="angle"] .sim-step');
      [...steps].at(-1)!.click();
    });
    seen.observe(document, { childList: true, subtree: true });
  });
  await openSim(page, ID, "?i=30&of=half");
  await expect(box(page, "angle")).not.toHaveValue(/^30/);
  // Still so once the page has settled: the address follows what is on the bench.
  await expect(page).not.toHaveURL(/i=30&/);
  await expect(page).toHaveURL(/of=half/);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID, "?of=prism&light=white&i=50");
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  // From the top: scrolled, a button passing under the pinned stage would count as covered.
  await page.evaluate(() => window.scrollTo(0, 0));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench and the view from above are both in view", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".gp-svg")).toBeInViewport();
  await expect(page.getByText("From straight above")).toBeInViewport();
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
  await type(page, "angle", "0");
  await expect(found(page, "straight")).toBeVisible();
  await context.setOffline(false);
});
