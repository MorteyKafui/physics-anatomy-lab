import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The ripple tank, on the shared simulation screen (ADRs 0049, 0061 and 0071).
const ID = "ripple-tank";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const slider = (page: Page, name: string) => page.getByRole("slider", { name, exact: true });
const happens = (page: Page) => page.locator("[data-happens]");

/** The water as it is drawn: how bright each of some places is, 0 to 255, cm on the rule and aside. */
const waterAt = (page: Page, places: readonly (readonly [number, number])[]) =>
  page.locator(".rk-stage canvas").evaluate((canvas: HTMLCanvasElement, at) => {
    const pen = canvas.getContext("2d")!;
    return at.map(([along, side]) => {
      const [r, g, b] = pen.getImageData(
        Math.round(along * 10),
        120 - Math.round(side * 10),
        1,
        1,
      ).data;
      return (r! + g! + b!) / 3;
    });
  }, places);
/** How much a place's brightness changes over a wave, watched for a second and a half. */
async function swing(page: Page, places: readonly (readonly [number, number])[]) {
  const seen: number[][] = places.map(() => []);
  for (let i = 0; i < 12; i++) {
    (await waterAt(page, places)).forEach((v, n) => seen[n]!.push(v));
    await page.waitForTimeout(120);
  }
  return seen.map((v) => Math.max(...v) - Math.min(...v));
}
/** Waits until a new set-up's waves are on the water: they come a moment after the control. */
const drawn = async (page: Page) => {
  await expect
    .poll(async () => {
      const row = Array.from({ length: 40 }, (_, i) => [6 + i * 0.7, -10] as const);
      const v = await waterAt(page, row);
      return Math.max(...v) - Math.min(...v);
    })
    .toBeGreaterThan(8);
};

test("two dippers: the water moves where their waves add up, and is still where they cancel", async ({
  page,
}) => {
  await openSim(page, ID);
  await drawn(page);
  // At 26 cm the ways are the same on the middle line, and half a wave different 4.5 cm aside.
  const [loud, quiet] = (await swing(page, [
    [26, 0],
    [26, 4.5],
  ])) as [number, number];
  expect(loud).toBeGreaterThan(35);
  expect(quiet).toBeLessThan(loud / 4);
  await expect(page.locator("[data-watch]")).toContainText("200");
  await expect(happens(page)).toContainText("The two waves arrive in step");
  await type(page, "side", "4.5");
  await expect(found(page, "quiet")).toContainText("0.5 waves further");
  await expect(happens(page)).toContainText("The two waves arrive opposite");
  await type(page, "side", "9.6");
  await expect(found(page, "loud")).toContainText("a whole wave further");
});

test("the motor stops and starts, and the water comes to rest", async ({ page }) => {
  await openSim(page, ID);
  await drawn(page);
  await button(page, "Motor on or off").click();
  await expect(said(page)).toContainText("comes to rest");
  await expect(readout(page)).toHaveText("Motor off");
  const flat = async () => {
    const v = await waterAt(page, [
      [8, 2],
      [14, 0],
      [20, -3],
      [30, 5],
    ]);
    return Math.max(...v) - Math.min(...v);
  };
  await expect.poll(flat).toBe(0);
  await button(page, "Motor on or off").click();
  await expect.poll(flat).toBeGreaterThan(10);
});

test("paused, nothing moves; it is never drawn faster than 10 times slower", async ({ page }) => {
  await openSim(page, ID);
  await drawn(page);
  await expect(button(page, "10× slower")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Real time")).toHaveCount(0);
  await button(page, "Pause").click();
  const places = [
    [12, 0],
    [18, 3],
    [27, -2],
  ] as const;
  const now = await waterAt(page, places);
  await page.waitForTimeout(400);
  expect(await waterAt(page, places)).toEqual(now);
});

test("each look has its own water, controls, formula and lines", async ({ page }) => {
  await openSim(page, ID);
  for (const [look, thing, control, formula] of [
    ["Bounce: reflection", "wall", "turn", "r = i"],
    ["Bend: refraction", "shallow", "over", "sin r = sin i"],
    ["Spread: diffraction", "barrier", "width", "sin θ = λ ÷ a"],
  ] as const) {
    await button(page, look).click();
    await expect(page.locator(`[data-thing="${thing}"]`)).toHaveCount(1);
    await expect(box(page, control)).toBeVisible();
    await expect(happens(page)).toContainText(formula);
    await expect(page.locator(".sim-graph .now")).toHaveCount(1);
  }
  await button(page, "Meet: interference").click();
  await expect(page.locator("[data-thing]")).toHaveCount(0);
  await expect(happens(page)).toContainText("n = (r2 − r1) ÷ λ");
});

test("the wall turns the waves, stands them still, and a hollow one gathers them", async ({
  page,
}) => {
  await openSim(page, ID, "?look=bounce");
  await type(page, "turn", "45");
  await expect(found(page, "right")).toContainText("90° in all");
  await tool(page, "Lines and angles").click();
  await expect(page.locator(".rk-lines")).toContainText("45°");
  await type(page, "turn", "0");
  await type(page, "side", "0");
  await type(page, "along", "22");
  await expect(found(page, "still")).toContainText("half a wave away");
  await button(page, "Hollow").click();
  await type(page, "along", "18.8");
  await expect(found(page, "focus")).toContainText("8 cm");
});

test("shallow water: the waves crowd together, bend, and are measured on both sides", async ({
  page,
}) => {
  await openSim(page, ID, "?look=bend");
  await tool(page, "Measure the waves").click();
  await expect(page.locator("[data-ruler]")).toHaveCount(2);
  await type(page, "over", "1");
  await expect(found(page, "slow")).toContainText("1.47 cm long, against 2.34 cm");
  await expect(page.locator("[data-ruler]").first()).toContainText(/\d waves: /);
  await type(page, "slant", "50");
  await expect(found(page, "turned")).toContainText("They came at 50°");
  await type(page, "slant", "0");
  await expect(found(page, "straight")).toBeVisible();
  await more(page, "readings");
  await expect(reading(page, "over")).toHaveText("14.7 cm/s");
  await expect(reading(page, "speed")).toHaveText("23.4 cm/s");
});

test("a gap: rings from a narrow one, a shadow beside a wide one, and stripes from two", async ({
  page,
}) => {
  await openSim(page, ID, "?look=spread");
  await type(page, "width", "1");
  await expect(found(page, "ring")).toContainText("sends out rings");
  await expect(happens(page)).toContainText("there is no still line");
  await type(page, "width", "8");
  await expect(found(page, "shadow")).toContainText("17° from straight on");
  // Beside the beam the water hardly moves; in it, it does.
  await page.waitForTimeout(600);
  const [beam, shadow] = (await swing(page, [
    [22, 0],
    [22, 9.5],
  ])) as [number, number];
  expect(beam).toBeGreaterThan(3 * shadow);
  await button(page, "Two").click();
  await type(page, "width", "1");
  for (const side of ["2.1", "2.2", "2.3", "2.4"]) {
    await type(page, "side", side);
    await page.waitForTimeout(450);
    if (await found(page, "stripe").count()) break;
  }
  await expect(found(page, "stripe")).toContainText("dark stripes");
});

test("the cork, the dippers and the wall are dragged, and moved by the keys", async ({ page }) => {
  await openSim(page, ID);
  const cork = slider(page, "The cork");
  await cork.focus();
  await page.keyboard.press("ArrowUp");
  await expect(box(page, "side")).toHaveValue("0.2");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(box(page, "along")).toHaveValue("24.0");
  await expect(cork).toHaveAttribute(
    "aria-valuetext",
    "24.0 cm along the rule, 0.2 cm from the middle",
  );
  const drag = async (name: string, dx: number, dy: number) => {
    // By centimetres of water on the page.
    const water = (await page.locator(".rk-stage canvas").boundingBox())!;
    const at = (await slider(page, name).boundingBox())!;
    const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + (dx * water.width) / 36, y - (dy * water.height) / 24, { steps: 4 });
    await page.mouse.up();
  };
  await drag("The cork", -4, 5);
  expect(Number(await box(page, "along").inputValue())).toBeCloseTo(20, 0);
  expect(Number(await box(page, "side").inputValue())).toBeCloseTo(5.2, 0);
  await drag("The dippers' distance apart", 0, 1);
  await expect(box(page, "apart")).toHaveValue("8.0");
  await button(page, "Bounce: reflection").click();
  const wall = slider(page, "The wall's turn");
  await wall.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box(page, "turn")).toHaveValue("21");
  await drag("The wall's turn", 3, -3);
  expect(Number(await box(page, "turn").inputValue())).toBeGreaterThan(35);
  await page.keyboard.press("Enter");
  await expect(readout(page)).toHaveText("Motor off");
});

test("the ruler goes along with the crests, and the paths say how many waves long they are", async ({
  page,
}) => {
  await openSim(page, ID, "?by=bar&f=10&d=8");
  await tool(page, "Measure the waves").click();
  await expect(page.locator("[data-ruler]")).toHaveText("5 waves: 11.7 cm");
  const at = () => page.locator(".rk-span").getAttribute("d");
  const was = await at();
  await expect.poll(at).not.toBe(was);
  await button(page, "Two dippers").click();
  await tool(page, "Lines and angles").click();
  await expect(page.locator("[data-way]")).toHaveCount(2);
  await expect(page.locator(".rk-quiet")).toHaveCount(6);
});

test("a hidden speed is measured with the ruler, and two guesses are shown on the water", async ({
  page,
}) => {
  await openSim(page, ID);
  await more(page, "puzzles");
  await page.locator('[data-start="speed"]').click();
  for (const id of ["look", "source", "depth"])
    await expect(page.locator(`[data-control="${id}"]`)).toHaveCount(0);
  await expect(happens(page)).toHaveCount(0);
  await expect(button(page, "Speed and frequency")).toHaveCount(0);
  await tool(page, "Measure the waves").click();
  const ruler = (await page.locator("[data-ruler]").textContent())!;
  const [, n, cm] = /(\d) waves: ([\d.]+) cm/.exec(ruler)!;
  const f = parseFloat((await page.locator('[data-digits="speed"]').textContent())!);
  const answer = page.getByRole("textbox", { name: /Speed of the waves/ });
  await answer.fill("5");
  await answer.press("Enter");
  await expect(page.locator("[data-puzzle-said]")).toContainText("Measure the waves");
  await answer.fill(((f * Number(cm)) / Number(n)).toFixed(1));
  await answer.press("Enter");
  await expect(page.locator("[data-puzzle-said][data-right]")).toContainText("v = f × λ");
  await button(page, "Back to exploring").click();
  await page.locator('[data-start="narrower"]').click();
  await expect(page.locator('[data-thing="barrier"]')).toHaveCount(1);
  await button(page, "Waves that spread wider").click();
  await expect(page.locator("[data-puzzle-said]")).toContainText("spread more, not less");
  await expect(box(page, "width")).toHaveValue("1.0");
});

test("a share link opens on its set-up, and nonsense in it is kept in range", async ({ page }) => {
  await openSim(page, ID, "?look=spread&n=2&f=12.5&a=1.5&b=7&x=28&y=-4");
  await expect(button(page, "Spread: diffraction")).toHaveAttribute("aria-pressed", "true");
  await expect(box(page, "frequency")).toHaveValue("12.5");
  await expect(box(page, "between")).toHaveValue("7.0");
  await expect(page.locator('[data-digits="speed"]')).toHaveText("12.5 Hz");
  await openSim(page, ID, "?look=fly&f=999&d=cat&y=-80&by=nobody");
  await expect(button(page, "Meet: interference")).toHaveAttribute("aria-pressed", "true");
  await expect(box(page, "frequency")).toHaveValue("20.0");
  await expect(box(page, "depth")).toHaveValue("8.0");
  await expect(box(page, "side")).toHaveValue("-11.0");
});

test("with motion reduced the water is drawn once and stands still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSim(page, ID);
  await drawn(page);
  const places = [
    [12, 0],
    [20, 2],
  ] as const;
  const now = await waterAt(page, places);
  await page.waitForTimeout(400);
  expect(await waterAt(page, places)).toEqual(now);
  // It still answers a change.
  await type(page, "frequency", "15");
  await expect.poll(() => waterAt(page, places)).not.toEqual(now);
});

test("a picture of it has the water in it", async ({ page }) => {
  await openSim(page, ID);
  await drawn(page);
  const saved = page.waitForEvent("download");
  await button(page, "Snapshot").click();
  const file = await (await saved).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of file) chunks.push(chunk as Buffer);
  const colours = await page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), {
      width: image.width,
      height: image.height,
    });
    const pen = canvas.getContext("2d")!;
    pen.drawImage(image, 0, 0);
    // A line across the water, at twice the drawing's own size.
    const { data } = pen.getImageData(300, 520, 900, 1);
    const blue = Array.from({ length: 900 }, (_, i) => data[4 * i]!);
    return [Math.min(...blue), Math.max(...blue)];
  }, Buffer.concat(chunks).toString("base64"));
  expect(colours[1]! - colours[0]!).toBeGreaterThan(40);
});

test("opened once, it works with no connection", async ({ page, context }) => {
  await openSim(page, ID);
  await onDevice(page, ID);
  await context.setOffline(true);
  await page.reload();
  await drawn(page);
  await type(page, "side", "4.5");
  await expect(found(page, "quiet")).toBeVisible();
});

test("every part open, it has no serious accessibility issues in any look", async ({ page }) => {
  for (const look of ["meet", "bounce", "bend", "spread"]) {
    await openSim(page, ID, `?look=${look}`);
    for (const part of ["puzzles", "see", "readings", "why", "walk"] as const)
      await more(page, part);
    await tool(page, "Lines and angles").click();
    // From the top: scrolled, a button passing under the pinned stage would count as covered.
    await page.evaluate(() => window.scrollTo(0, 0));
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
      look,
    ).toEqual([]);
  }
});
