import { expect, test, type Locator, type Page } from "@playwright/test";

import { pickApparatus, toBuild } from "./lens-walk";

/**
 * Dragging a holder along the optical bench with the mouse (both lens experiments share the
 * bench). The bench runs diagonally in the drawing; the hand drifts up and down as it drags. The
 * holder must follow only the movement along the bench, so it never steps back while the pointer
 * keeps going one way, and it lands on the rule's millimetre when let go.
 */

const centre = async (handle: Locator) => {
  const b = (await handle.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

/** Drag in half-pixel steps, the hand wobbling 3 px up and down; every place seen on the way. */
async function wobblyDrag(page: Page, handle: Locator, by: number) {
  const start = await centre(handle);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  const seen: { cm: number; x: number }[] = [];
  const steps = Math.abs(by) * 2;
  for (let i = 1; i <= steps; i++) {
    const wobble = [0, 3, 1, -3, -1][i % 5]!;
    await page.mouse.move(start.x + (by * i) / steps, start.y + wobble);
    seen.push({
      cm: Number(await handle.getAttribute("aria-valuenow")),
      x: (await centre(handle)).x,
    });
  }
  await page.mouse.up();
  return seen;
}

const oneWay = (values: number[], dir: 1 | -1) =>
  values.every((v, i) => i === 0 || (v - values[i - 1]!) * dir >= -1e-9);

for (const [method, holder] of [
  ["screen", "lens"],
  ["screen", "screen"],
  ["pins", "pin-search"],
] as const) {
  test(`the ${holder} follows a wobbly mouse drag one way only, and lands on a millimetre (${method})`, async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "A mouse drag");
    await toBuild(page, method);
    await pickApparatus(page, method);
    const handle = page.locator(`[data-holder-handle="${holder}"]`);
    const before = Number(await handle.getAttribute("aria-valuenow"));

    // Along the bench away from the ray box first, then back.
    const dir = 1;
    const out = await wobblyDrag(page, handle, 40);
    expect(out.length).toBeGreaterThan(10);
    expect(
      oneWay(
        out.map((s) => s.cm),
        dir,
      ),
    ).toBe(true);
    expect(
      oneWay(
        out.map((s) => s.x),
        dir,
      ),
    ).toBe(true);
    await expect
      .poll(async () => Number(await handle.getAttribute("aria-valuenow")))
      .toBeGreaterThan(before);
    const placed = Number(await handle.getAttribute("aria-valuenow"));
    expect(Math.abs(placed * 10 - Math.round(placed * 10))).toBeLessThan(1e-6);

    const back = await wobblyDrag(page, handle, -20);
    expect(
      oneWay(
        back.map((s) => s.cm),
        -1,
      ),
    ).toBe(true);
    expect(
      oneWay(
        back.map((s) => s.x),
        -1,
      ),
    ).toBe(true);
    await expect
      .poll(async () => Number(await handle.getAttribute("aria-valuenow")))
      .toBeLessThan(placed);
  });
}
