import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";
import { SIMS } from "./sims";

// The Simulations page (design/mockups/redesign/simulations.html, ADR 0049): a card for each, by topic.
const PAGE = `${WEB}/simulations`;
const cards = (page: Page) => page.locator("[data-card]:visible");
const search = (page: Page) => page.getByRole("searchbox", { name: "Find a simulation" });

test("a card for each, in its topic: picture, title and a line; every one opens", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto(PAGE);
  await expect(page.getByRole("heading", { level: 1, name: "Simulations" })).toBeVisible();
  // From A to Z, as in the header's menu.
  await expect(page.locator("main h2")).toHaveText([
    "Electricity and magnetism",
    "Heat",
    "Light",
    "Mechanics",
    "Modern physics",
    "Waves and sound",
  ]);
  for (const { id, topic } of SIMS)
    await expect(page.locator(`[data-topic="${topic}"] [data-card="${id}"]`)).toHaveCount(1);
  // Every picture loads, once it is scrolled to.
  for (const img of await page.locator("[data-card] img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
  for (const { id, name } of SIMS) {
    await page.goto(PAGE);
    await page.locator(`[data-card="${id}"]`).getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`/simulations/${id}`));
  }
});

test("a topic's button shows its simulations, and the address keeps it", async ({ page }) => {
  await page.goto(PAGE);
  const topics = page.getByRole("group", { name: "Filter by topic" });
  const topic = (name: string) => topics.getByRole("button", { name, exact: true });
  await expect(topic("All")).toHaveAttribute("aria-pressed", "true");
  await topic("Waves and sound").click();
  const waves = SIMS.filter((s) => s.topic === "waves").length;
  await expect(cards(page)).toHaveCount(waves);
  await page.reload();
  await expect(topic("Waves and sound")).toHaveAttribute("aria-pressed", "true");
  await expect(cards(page)).toHaveCount(waves);
});

test("the search finds words that are not on a card, says when nothing matches, and clears", async ({
  page,
}) => {
  await page.goto(PAGE);
  await search(page).fill("boyle");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toHaveAttribute("data-card", "gas-syringe");
  // A word of a topic's name finds the topic; part of one finds only what has it in its own words.
  await search(page).fill("magnetism");
  await expect(cards(page)).toHaveCount(SIMS.filter((s) => s.topic === "electricity").length);
  await search(page).fill("magnet");
  await expect(page.locator('[data-card="magnet-and-coil"]')).toBeVisible();
  await expect(page.locator('[data-card="lamps"]')).toBeHidden();
  await search(page).fill("KEPLER");
  await expect(cards(page)).toHaveAttribute("data-card", "planets-and-orbits");
  await search(page).fill("zebra");
  await expect(page.getByText("No simulation matches “zebra”")).toBeVisible();
  await page.getByRole("button", { name: "Clear the search" }).click();
  await expect(search(page)).toBeFocused();
  await expect(cards(page)).toHaveCount(SIMS.length);

  // Inside a topic it looks there, and says so; Show them all undoes both.
  await page.getByRole("button", { name: "Heat", exact: true }).last().click();
  await search(page).fill("laser");
  await expect(page.getByText("No simulation matches “laser” in this topic")).toBeVisible();
  await page.getByRole("button", { name: "Show them all" }).click();
  await expect(cards(page)).toHaveCount(SIMS.length);
  await search(page).fill("sound");
  await page.keyboard.press("Escape");
  await expect(search(page)).toHaveValue("");
});

test("no row of cards has a gap, whatever is shown", async ({ page }) => {
  await page.goto(PAGE);
  for (const find of ["", "wave", "e"]) {
    await search(page).fill(find);
    const gaps = await page.locator("[data-topic]:visible ul").evaluateAll((lists) =>
      lists.map((ul) => {
        const right = ul.getBoundingClientRect().right;
        const last = [...ul.children].filter((c) => (c as HTMLElement).offsetWidth).at(-1)!;
        return Math.round(right - last.getBoundingClientRect().right);
      }),
    );
    for (const gap of gaps) expect(gap, find).toBeLessThanOrEqual(11);
  }
});

test("it fits the page, and has no serious accessibility issues", async ({ page }) => {
  await page.goto(PAGE);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});
