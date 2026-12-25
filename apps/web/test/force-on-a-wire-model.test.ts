import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/force-on-a-wire/happens";
import {
  fieldOf,
  forceOf,
  formulaOf,
  G,
  gramsOf,
  gramsText,
  INITIAL,
  leastAngle,
  linesOf,
  settled,
  wayOf,
  type WireState,
} from "../src/app/simulations/force-on-a-wire/model";
import { WIRE_PUZZLES } from "../src/app/simulations/force-on-a-wire/puzzles";
import { FORCE_ON_A_WIRE } from "../src/app/simulations/force-on-a-wire/sim";

const lines = (s: WireState) =>
  [...linesOf(s).matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)].map(
    (m) => m.slice(1).map(Number) as [number, number, number, number],
  );

describe("the push on the wire", () => {
  test("is up with the current toward us and north on the left, and the balance shows more", () => {
    expect(wayOf(INITIAL)).toBe("up");
    expect(gramsOf(INITIAL)).toBeGreaterThan(0.5);
    expect(gramsOf(INITIAL) * G).toBeCloseTo(forceOf(INITIAL) * 1e3, 12);
    expect(wayOf({ ...INITIAL, current: -4 })).toBe("down");
    expect(wayOf({ ...INITIAL, swapped: true })).toBe("down");
    expect(forceOf({ ...INITIAL, current: -4, swapped: true })).toBeCloseTo(forceOf(INITIAL), 15);
  });

  test("is nothing without a current or along the field, and never shows as −0.00", () => {
    for (const s of [
      { ...INITIAL, current: 0 },
      { ...INITIAL, angle: 0 },
      { ...INITIAL, current: 0, swapped: true },
    ]) {
      expect(wayOf(s)).toBe("none");
      expect(gramsText(gramsOf(s))).toBe("0.00 g");
    }
    expect(gramsText(-0.004)).toBe("0.00 g");
  });

  test("follows the formula for a short wire, and hardly grows past the poles", () => {
    expect(forceOf(INITIAL) / formulaOf(INITIAL)).toBeGreaterThan(0.95);
    const [five, ten] = [5, 10].map((wire) => forceOf({ ...INITIAL, wire }));
    expect(ten! / five!).toBeLessThan(1.4);
    expect(ten!).toBeGreaterThan(five!);
  });

  test("the closer the magnets, the stronger the field", () => {
    const fields = [2, 3, 4, 5, 6].map(fieldOf);
    expect([...fields].sort((a, b) => b - a)).toEqual(fields);
  });
});

describe("the wire and the magnets never touch", () => {
  test("whatever is changed, its ends stay clear of the poles", () => {
    for (const gap of [2, 3.5, 6])
      for (const wire of [1, 1.5, 3, 5.5, 10])
        for (const angle of [0, 12, 45, 90]) {
          const s = settled({ ...INITIAL, gap, wire, angle });
          expect((wire / 2) * Math.cos((s.angle * Math.PI) / 180)).toBeLessThanOrEqual(
            gap / 2 - 0.2 + 1e-9,
          );
          expect(s.angle).toBeGreaterThanOrEqual(angle);
        }
    expect(leastAngle(INITIAL)).toBe(0);
    expect(FORCE_ON_A_WIRE.decode("l=10&d=2&a=0", INITIAL).angle).toBeGreaterThan(75);
  });
});

describe("the field's lines", () => {
  test("go straight across with no current, and there are more where the field is stronger", () => {
    const still = lines({ ...INITIAL, current: 0 });
    expect(still.length).toBeGreaterThan(50);
    for (const [, y0, , y1] of still) expect(Math.abs(y0 - y1)).toBeLessThan(0.11);
    const rows = (gap: number) =>
      new Set(lines({ ...INITIAL, current: 0, gap }).map(([, y]) => y)).size;
    expect(rows(2)).toBeGreaterThan(rows(5));
  });

  test("with the wire's own field they crowd under it when it is pushed up, and over it when down", () => {
    /** Lines that cross the upright through the wire within 12 mm under it, less those over it. */
    const under = (s: WireState) =>
      lines(s)
        .filter(([x0, , x1]) => x0 <= 0 !== x1 <= 0)
        .reduce((n, [, y]) => n + (Math.abs(y) < 12 ? Math.sign(y) : 0), 0);
    expect(under({ ...INITIAL, current: 10 })).toBeGreaterThan(0);
    expect(under({ ...INITIAL, current: -10 })).toBeLessThan(0);
    expect(under({ ...INITIAL, current: 10, swapped: true })).toBeLessThan(0);
  });
});

describe("words and puzzles", () => {
  test("every sum printed gives the number printed", () => {
    for (const s of [
      INITIAL,
      { ...INITIAL, angle: 33, current: -7.5 },
      settled({ ...INITIAL, wire: 9.5, gap: 2.5, current: 10 }),
      { ...INITIAL, current: 0 },
    ])
      for (const f of happensOf(s).formulas) {
        const [, left, right] = /^[Fm] = (.+) = ([\d.]+) (?:mN|g)$/.exec(f.worked)!;
        const value = Number(
          new Function(`return ${left!.replace(/×/g, "*").replace(/÷/g, "/")}`)(),
        );
        expect(Math.abs(value - Number(right)), f.worked).toBeLessThanOrEqual(
          0.006 * value + 0.0051,
        );
      }
  });

  test("the current is what the balance gives, to its own hundredth of a gram", () => {
    const p = WIRE_PUZZLES.find((x) => x.id === "weigh")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const current of p.secrets) {
      const s = p.start(current);
      const grams = parseFloat(gramsText(gramsOf(s)));
      const found = (grams * G) / (fieldOf(s.gap) * 1e3 * 0.03);
      expect(Math.abs(found - current), String(current)).toBeLessThan(p.within);
    }
  });

  test("the guesses are what the bench then does", () => {
    const [both, turn] = WIRE_PUZZLES;
    if (both?.kind !== "guess" || turn?.kind !== "guess") throw new Error("not guesses");
    expect(wayOf(both.to)).toBe("up");
    expect(forceOf(turn.to) / forceOf(turn.from)).toBeCloseTo(0.5, 1);
  });
});
