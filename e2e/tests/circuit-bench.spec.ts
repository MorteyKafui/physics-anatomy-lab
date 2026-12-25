import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The circuit bench (design/mockups/redesign/circuit-bench.html, ADR 0074), on the shared screen.
const ID = "circuit-bench";
const LOOP = "h00c-h10c-h20c-h30c-v00l-v01s-v40l-v41l";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const hint = (page: Page) => page.locator(".sim-hint");
const watch = (page: Page) => page.locator("[data-watch]");
const fromBox = (page: Page, kind: string) => page.locator(`[data-from-box="${kind}"]`);
/** A gap in the diagram, or on the bench. */
const gap = (page: Page, id: string) => page.locator(`.cb-in .cb-gap[data-gap="${id}"]`);
const onBench = (page: Page, id: string) => page.locator(`.cb-svg .cb-gap[data-gap="${id}"]`);
const picked = (page: Page) => page.locator("[data-picked-part]");
const brightness = (page: Page) =>
  page
    .locator("[data-bright]")
    .evaluateAll((els) => els.map((e) => Number((e as SVGElement).dataset.bright)));

test("the five things to find: everywhere at once, as bright, a short, a fuse, a cell turned round", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openSim(page, ID);
  await expect(watch(page)).toContainText("60");
  expect((await brightness(page))[0]).toBeGreaterThan(0.95);
  await button(page, "Open the switch").click();
  await expect(said(page)).toHaveText("The switch is open, and all the charge has stopped.");
  await expect(found(page, "open")).toContainText("Everywhere at once");
  expect(await brightness(page)).toEqual([0]);
  await button(page, "Close the switch").click();

  // A second lamp beside the first: two wires, one after another, then the lamp.
  await expect(button(page, "Two in parallel")).toHaveCount(0);
  await fromBox(page, "link").click();
  await expect(hint(page)).toHaveText("Press a gap between two posts to put the wire there");
  await gap(page, "v12").click();
  await gap(page, "v22").click();
  await fromBox(page, "lamp").click();
  await gap(page, "h13").click();
  await expect(found(page, "two")).toContainText("each lamp has all the battery's volts");
  await expect(watch(page)).toContainText("118");
  await expect(button(page, "Two in parallel")).toHaveAttribute("aria-pressed", "false");

  await fromBox(page, "link").click();
  for (const g of ["h01", "h11", "h21", "h31"]) await gap(page, g).click();
  await expect(hint(page)).toHaveAttribute("data-warns", "");
  await expect(found(page, "short")).toContainText("Nearly all of it takes the easy way");

  // A fuse where a wire was.
  await fromBox(page, "link").click();
  await gap(page, "v00").click();
  await button(page, "Take it off").click();
  await fromBox(page, "fuse").click();
  await gap(page, "v00").click();
  await expect(said(page)).toContainText("The fuse melted at");
  await expect(found(page, "fuse")).toContainText("before anything else could get too hot");
  await expect(page.locator(".cb-svg [data-melted]")).toHaveCount(1);
  await expect(picked(page)).toContainText("Melted");

  await button(page, "One lamp").click();
  await gap(page, "h20").click();
  await button(page, "Turn it round").click();
  await expect(found(page, "back")).toContainText("pushes against the others");
});

test("a part is dragged from the box to the bench, and taken off with Undo and with Delete", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a finger slides the box; a part is pressed, then its gap");
  await openSim(page, ID);
  const lamps = page.locator('.cb-svg [data-kind="lamp"]');
  const from = (await fromBox(page, "lamp").boundingBox())!;
  const to = (await onBench(page, "h11").boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(lamps).toHaveCount(2);
  await expect(fromBox(page, "lamp")).toHaveAttribute("aria-pressed", "false");
  await tool(page, "Undo").click();
  await expect(lamps).toHaveCount(1);
  await onBench(page, "h12").focus();
  await page.keyboard.press("Delete");
  await expect(lamps).toHaveCount(0);
  await tool(page, "Undo").click();
  await expect(lamps).toHaveCount(1);
});

test("a whole circuit is built with the keys alone", async ({ page }) => {
  await openSim(page, ID);
  await tool(page, "Clear").click();
  await expect(hint(page)).toHaveText("Press a part in the box, then a gap between two posts");
  const lay = async (kind: string, ...keys: string[]) => {
    await fromBox(page, kind).focus();
    await page.keyboard.press("Enter");
    // The board is one stop for Tab, on the gap that was used last.
    await page.locator('.cb-svg .cb-gap[tabindex="0"]').focus();
    for (const key of [...keys, "Enter"]) await page.keyboard.press(key);
  };
  // Round one square of the board, from the gap it opens on.
  await lay("cell");
  await lay("lamp", "ArrowDown", "ArrowRight");
  await expect(page.locator(".cb-svg .cb-part[data-at]")).toHaveCount(2);
  const at = await page
    .locator(".cb-svg .cb-part[data-at]")
    .evaluateAll((els) => els.map((e) => (e as SVGElement).dataset.at));
  expect(at).toContain("h12");
});

test("the voltmeter goes across the part pressed, and its ends are dragged to other posts", async ({
  page,
}) => {
  await openSim(page, ID);
  const reads = page.locator(".cb-reads");
  await tool(page, "Voltmeter").click();
  await expect(reads).toHaveText("5.93 V");
  await expect(page.locator(".cb-svg [data-volts]")).toHaveText("5.93 V");
  await gap(page, "h00").click();
  await expect(reads).toHaveText("1.49 V");
  // Its black end from the first cell's minus to the whole battery's.
  const end = (await page.locator('[data-probe="1"]').boundingBox())!;
  const there = (await gap(page, "h30").boundingBox())!;
  const one = (await gap(page, "h20").boundingBox())!;
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2);
  await page.mouse.down();
  await page.mouse.move(there.x + there.width / 2 + (there.x - one.x) / 2, end.y + end.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  await expect(reads).toHaveText("5.94 V");
});

test("the voltmeter's symbol keeps clear of the parts round it", async ({ page }) => {
  for (const [board, vm] of [
    // A second lamp under the first; the last column, where there is no room beyond it.
    [`${LOOP}-h02l-h12b-h22l-h32a-v12l-v22l-h13b`, "12-22"],
    [LOOP, "40-41"],
  ]) {
    await openSim(page, ID, `?on=${board}&vm=${vm}`);
    const meter = (await page.locator(".cb-name", { hasText: "V" }).boundingBox())!;
    const [x, y] = [meter.x + meter.width / 2, meter.y + meter.height / 2];
    for (const symbol of await page.locator(".cb-in [data-symbol] .cb-shape").all()) {
      const b = (await symbol.boundingBox())!;
      const inside = x > b.x - 8 && x < b.x + b.width + 8 && y > b.y - 8 && y < b.y + b.height + 8;
      expect(inside).toBe(false);
    }
    const all = (await page.locator(".cb-in").boundingBox())!;
    expect(x > all.x + 16 && x < all.x + all.width - 16).toBe(true);
  }
});

test("a needle voltmeter changes what it measures, and has a graph of its own", async ({
  page,
}) => {
  await openSim(page, ID);
  await expect(button(page, "Voltmeter's share")).toHaveCount(0);
  await button(page, "Sharing the volts").click();
  await expect(page.locator(".cb-reads")).toHaveText("2.00 V");
  await button(page, "Voltmeter's share").click();
  await button(page, "Digital, 10 MΩ").click();
  await expect(page.locator(".cb-reads")).toHaveText("3.00 V");
  await button(page, "Needle, 10 kΩ").click();
  // Both change together, so they still share equally.
  await type(page, "ohms", "1000");
  await expect(page.locator('.cb-in [data-symbol="resistor"]')).toHaveText(["1 kΩ", "1 kΩ"]);
  await expect(page.locator(".cb-reads")).toHaveText("2.86 V");
});

test("the test clips, the variable resistor, and why nothing flows", async ({ page }) => {
  await openSim(page, ID, `?on=${LOOP}-h02t-h12b-h22v50-h32a&at=h02`);
  await expect(hint(page)).toHaveText("Press a part to read it, or the switch to open it");
  await button(page, "Plastic strip").click();
  await expect(hint(page)).toHaveText("Plastic does not conduct, so the loop is broken");
  await expect(page.locator("[data-happens]")).toContainText("Nothing flows");
  await button(page, "Copper coin").click();
  await gap(page, "h22").click();
  const bright = async () => (await brightness(page))[0]!;
  await type(page, "knob", "200");
  await expect(page.locator('.cb-in [data-symbol="variable"]')).toHaveText("200 Ω");
  const dim = await bright();
  await type(page, "knob", "0");
  await expect.poll(bright).toBeGreaterThan(dim + 0.3);
});

test("the readings are the model's, and a share link opens on its board", async ({ page }) => {
  await openSim(page, ID, `?on=${LOOP}-h02l-h12b-h22l-h32a-v12l-v22l-h13b&at=h12`);
  await more(page, "readings");
  await expect(reading(page, "main")).toHaveText("118 mA");
  await expect(reading(page, "amps")).toHaveText("59 mA");
  await expect(reading(page, "lit")).toHaveText("2");
  await expect(readout(page)).toHaveText("5.85 V, 59 mA");
  await expect(page.locator(".cb-svg [data-digits]")).toHaveText("118 mA");
  await expect(page.locator("[data-happens]")).toContainText("118.4 = 59.2 + 59.2 mA");
  // Nonsense leaves the opening board.
  await openSim(page, ID, "?on=zebra&at=h99&vm=99-98&kind=cat");
  await expect(watch(page)).toContainText("60");
});

test("an unmarked resistor is found with the two meters, and guesses are answered on the bench", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => (Math.random = () => 0.99));
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="unmarked"]').click();
  await expect(box(page, "ohms")).toHaveCount(0);
  await expect(page.locator('.cb-in [data-symbol="resistor"]')).toHaveText("?");
  await gap(page, "h12").click();
  await expect(picked(page)).toHaveText(/ResistorNot marked$/);
  await tool(page, "Voltmeter").click();
  await expect(page.locator(".cb-reads")).toHaveText(/^5\.\d\d V$/);
  const volts = parseFloat((await page.locator(".cb-reads").textContent())!);
  const amps = parseFloat((await page.locator(".cb-svg [data-digits]").textContent())!) / 1000;
  const puzzle = page.locator('[data-puzzle="unmarked"]');
  await puzzle.getByRole("textbox").fill((volts / amps).toFixed(1));
  await puzzle.getByRole("button", { name: "Check" }).click();
  await expect(puzzle.locator("[data-puzzle-said]")).toContainText("Yes: 82.0 Ω.");
  await expect(page.locator('.cb-in [data-symbol="resistor"]')).toHaveText("82 Ω");
});

test("two ammeters show that a lamp does not use current up", async ({ page }) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="used"]').click();
  const digits = page.locator(".cb-svg [data-digits]");
  await expect(digits).toHaveText(["0 mA", "0 mA"]);
  await button(page, "Both the same").click();
  await expect(digits).toHaveText(["60 mA", "60 mA"]);
  await expect(page.locator("[data-puzzle-said]")).toContainText("energy, not charge");
});

test("the charge moves, faster for more, stops when paused, and can be electrons", async ({
  page,
}) => {
  await openSim(page, ID);
  const dots = page.locator(".cb-charge");
  await expect(dots).toHaveCount(12);
  const place = () => dots.first().evaluate((el) => (el as SVGElement).style.strokeDashoffset);
  const was = await place();
  await expect.poll(place).not.toBe(was);
  await button(page, "Pause").click();
  const held = await place();
  await page.waitForTimeout(300);
  expect(await place()).toBe(held);
  await more(page, "see");
  await page.getByText("Show the charge as electrons").click();
  await expect(page.locator(".cb-charge[data-electrons]")).toHaveCount(12);
  await tool(page, "Moving charge").click();
  await expect(dots).toHaveCount(0);
  await tool(page, "Volts at posts").click();
  await expect(page.locator('[data-post="00"]')).toHaveText("5.9 V");
  await expect(page.locator('[data-post="40"]')).toHaveText("0.0 V");
});

test("with motion reduced the charge is drawn still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  const dot = page.locator(".cb-charge").first();
  const place = () => dot.evaluate((el) => (el as SVGElement).style.strokeDashoffset);
  const was = await place();
  await page.waitForTimeout(300);
  expect(await place()).toBe(was);
});

test("every part open, it has no serious accessibility issues", async ({ page }) => {
  await openSim(page, ID);
  await tool(page, "Voltmeter").click();
  await fromBox(page, "lamp").click();
  for (const part of ["see", "readings", "why", "walk"] as const) await more(page, part);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
  ).toEqual([]);
});

test("on a phone the bench, the diagram and the box are in view, and every gap can be pressed", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a phone's layout");
  await openSim(page, ID);
  await expect(page.locator(".cb-svg")).toBeInViewport();
  await expect(page.locator(".cb-in svg")).toBeInViewport();
  await expect(fromBox(page, "cell")).toBeInViewport();
  for (const g of ["h00", "v42", "h33"]) {
    const b = (await gap(page, g).boundingBox())!;
    expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(24);
  }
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
  await button(page, "Open the switch").click();
  await expect(found(page, "open")).toBeVisible();
  await context.setOffline(false);
});
