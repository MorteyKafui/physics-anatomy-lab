import { describe, expect, test } from "bun:test";

import { shareOf } from "../src/app/_topics/by-topic";

const WIDTH = { third: 2, half: 3, whole: 6 };

describe("cards by topic", () => {
  test("however many a topic has, every row is filled", () => {
    for (let n = 1; n <= 40; n++) {
      let row = 0;
      for (let i = 0; i < n; i++) {
        row += WIDTH[shareOf(i, n)];
        expect(row, `${n} cards, card ${i + 1}`).toBeLessThanOrEqual(6);
        if (row === 6) row = 0;
      }
      expect(row, `${n} cards`).toBe(0);
    }
  });

  test("one lies across its row, two and four go in halves, three in thirds", () => {
    expect(shareOf(0, 1)).toBe("whole");
    for (const n of [2, 4]) expect(shareOf(0, n)).toBe("half");
    expect(shareOf(2, 3)).toBe("third");
  });
});
