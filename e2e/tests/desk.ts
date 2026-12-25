import { expect, type Page } from "@playwright/test";

/**
 * The graph on the stage and its guide (ADR 0058). The student plots it whatever the help level, so a
 * test that is about something later asks the lab to draw it, and a beginner's run plots it as told.
 */

export const guide = (page: Page) => page.getByRole("complementary", { name: "Coach" });
export const paper = (page: Page) =>
  page.getByRole("region", { name: "Graph sheet" }).locator('svg[role="application"]');
const done = (page: Page) => page.locator('[data-graph-task="done"]');

/** "Draw it for me": the lab finishes the graph, whatever is left of it. */
export async function drawForMe(page: Page) {
  await expect(paper(page)).toBeVisible();
  const ask = page.getByRole("button", { name: "Draw it for me" });
  await expect(ask.or(done(page)).first()).toBeVisible();
  if (await ask.isVisible()) await ask.click();
  await expect(done(page)).toBeVisible();
}

/** The ring "Show me where" draws, once it stands still: on a phone the page scrolls to it first. */
export async function shownTarget(page: Page) {
  const target = paper(page).locator('[data-graph="target"]');
  let was = "";
  await expect
    .poll(async () => {
      const at = JSON.stringify(await target.boundingBox());
      const still = at === was;
      was = at;
      return still;
    })
    .toBe(true);
  return target;
}

/**
 * Plot the graph as the lab says, and only that: ask where each point goes and put a cross there,
 * then move the end of the line it names, the way it says, until it says the line is balanced.
 */
export async function plotAsTold(page: Page) {
  await expect(paper(page)).toBeVisible();
  for (let point = 0; point < 20; point += 1) {
    const show = page.getByRole("button", { name: "Show me where" });
    if (!(await show.isVisible())) break;
    const task = await page.locator("#graph-status").textContent();
    await show.click();
    const target = await shownTarget(page);
    await target.click({ force: true });
    await expect(page.locator("#graph-status")).not.toHaveText(task ?? "");
  }
  const note = page.locator('[data-graph-note="no"]');
  for (let turn = 0; turn < 600; turn += 1) {
    if (await done(page).isVisible()) return;
    const said = (await note.textContent({ timeout: 2_000 }).catch(() => "")) ?? "";
    const move = /The (left|right) end is too (high|low)/.exec(said);
    if (!move) continue;
    const end = page.locator(`[data-line-end="${move[1]}"]`);
    const was = (await end.getAttribute("aria-valuenow"))!;
    await end.press(move[2] === "high" ? "ArrowDown" : "ArrowUp");
    // What is said next is about the line as it is then: read sooner, it sent the end too far, and
    // back again, for ever.
    await expect(end).not.toHaveAttribute("aria-valuenow", was);
  }
  await expect(done(page)).toBeVisible();
}

/** Open "Axes and scales", which is folded away while the lab leads. */
export async function openAxes(page: Page) {
  const axes = guide(page).locator("details", { hasText: "Axes and scales" });
  if ((await axes.getAttribute("open")) === null) await axes.locator("summary").click();
  await expect(guide(page).getByRole("group", { name: "Across (x)" })).toBeVisible();
}

/** Press the paper where a value goes, using the scales the guide shows. */
export async function pressAt(page: Page, x: number, y: number) {
  const axis = async (name: "Across (x)" | "Up (y)") => {
    const group = guide(page).getByRole("group", { name });
    return {
      per: Number(await group.getByLabel("2 cm stands for").inputValue()),
      start: Number(await group.getByLabel("Starts at").inputValue()),
    };
  };
  await openAxes(page);
  const ax = await axis("Across (x)");
  const ay = await axis("Up (y)");
  const [vx, vy, vw, vh] = (await paper(page).getAttribute("viewBox"))!.split(" ").map(Number);
  const landscape = (await page.locator('[data-graph-stage="landscape"]').count()) > 0;
  const box = (await paper(page).boundingBox())!;
  const mmX = ((x - ax.start) / ax.per) * 20;
  const mmY = (landscape ? 200 : 240) - ((y - ay.start) / ay.per) * 20;
  // Relative to the paper, so Playwright scrolls it into view first.
  await paper(page).click({
    position: { x: ((mmX - vx!) / vw!) * box.width, y: ((mmY - vy!) / vh!) * box.height },
  });
}
