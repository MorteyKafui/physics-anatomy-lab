import { describe, expect, test } from "bun:test";

import { placeCard } from "../src/components/tour";

const view = { width: 1440, height: 900 };
const card = { width: 360, height: 200 };

describe("where the tour's card goes", () => {
  test("below the part when it fits, centred on it", () => {
    expect(placeCard({ left: 500, top: 100, width: 200, height: 100 }, card, view)).toEqual({
      left: 420,
      top: 220,
    });
  });

  test("above the part when there is no room below", () => {
    expect(placeCard({ left: 500, top: 600, width: 200, height: 250 }, card, view).top).toBe(380);
  });

  test("over a part as tall as the screen, kept on screen", () => {
    const at = placeCard({ left: 0, top: 0, width: 1440, height: 900 }, card, view);
    expect(at.top).toBe(900 - 200 - 12);
  });

  test("never off the side, even on a phone", () => {
    const phone = { width: 375, height: 812 };
    const at = placeCard({ left: 330, top: 10, width: 40, height: 40 }, card, phone);
    expect(at.left).toBe(12);
    expect(placeCard({ left: 0, top: 10, width: 40, height: 40 }, card, phone).left).toBe(12);
  });
});
