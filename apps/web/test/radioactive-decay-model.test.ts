import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/radioactive-decay/happens";
import {
  activityOf,
  arrivingOf,
  countedAt,
  curveAt,
  endOf,
  halfOf,
  INITIAL,
  leftAt,
  NUCLEI,
  rate,
  rateAt,
  rateCurve,
  showsOf,
  SOURCES,
  whole,
  windowOf,
  type DecayState,
} from "../src/app/simulations/radioactive-decay/model";
import { DECAY_PUZZLES } from "../src/app/simulations/radioactive-decay/puzzles";
import { DECAY_WALK } from "../src/app/simulations/radioactive-decay/walk";

const every: DecayState[] = SOURCES.flatMap((source) =>
  NUCLEI.flatMap((nuclei) =>
    [1, 4, 10].map((distance) => ({ ...INITIAL, source, nuclei, distance })),
  ),
);

describe("a run of a source", () => {
  test("starts whole, only loses nuclei, only gains counts, and keeps near its curve", () => {
    for (const s of every) {
      expect(leftAt(s, 0)).toBe(s.nuclei);
      expect(countedAt(s, 0)).toBe(0);
      let [left, counted] = [s.nuclei, 0];
      for (let i = 1; i <= 50; i += 1) {
        const t = (endOf(s) * i) / 50;
        expect(leftAt(s, t)).toBeLessThanOrEqual(left);
        expect(countedAt(s, t)).toBeGreaterThanOrEqual(counted);
        [left, counted] = [leftAt(s, t), countedAt(s, t)];
        const share = curveAt(s, t) / s.nuclei;
        const spread = Math.sqrt(s.nuclei * share * (1 - share));
        expect(Math.abs(left - curveAt(s, t)), JSON.stringify(s)).toBeLessThan(5 * spread + 1);
      }
    }
  });

  test("the same source is the same run, and a fresh one is another", () => {
    const at = (s: DecayState) => [10, 40, 90, 200].map((t) => leftAt(s, t));
    expect(at(INITIAL)).toEqual(at({ ...INITIAL }));
    expect(at(INITIAL)).not.toEqual(at({ ...INITIAL, fresh: 2 }));
  });

  test("the counter's rate is what it counted, and follows its own curve", () => {
    const s: DecayState = { ...INITIAL, nuclei: 2_000_000, distance: 3 };
    for (const t of [20, 70, 150, 300]) {
      const w = windowOf(s);
      expect(rateAt(s, t) * w).toBeCloseTo(countedAt(s, t) - countedAt(s, t - w), -1);
      const spread = Math.sqrt(rateCurve(s, t) / w);
      expect(Math.abs(rateAt(s, t) - rateCurve(s, t)), String(t)).toBeLessThan(5 * spread);
    }
    expect(rateAt(s, 0)).toBe(0);
  });

  test("twice as far off a quarter arrives, and close up a strong source is undercounted", () => {
    const at = (distance: number, nuclei = 2_000_000) =>
      arrivingOf({ ...INITIAL, nuclei, distance });
    expect(at(5) / at(10)).toBeCloseTo(4, 0);
    const close = { ...INITIAL, nuclei: 2_000_000, distance: 1 };
    expect(showsOf(close) / arrivingOf(close)).toBeLessThan(0.8);
    expect(showsOf(INITIAL) / arrivingOf(INITIAL)).toBeGreaterThan(0.99);
    expect(activityOf(INITIAL, halfOf(INITIAL)) / activityOf(INITIAL)).toBeCloseTo(0.5, 12);
  });

  test("the formula holds for a few counts and breaks for many", () => {
    const missed = (n: number) => 1000 - DECAY_WALK.at(INITIAL, n).full;
    expect(missed(10)).toBeLessThan(20);
    expect(missed(1000)).toBeGreaterThan(100);
  });

  test("numbers are written to be read", () => {
    expect(whole(2_000_000)).toBe("2\u2009000\u2009000");
    expect([rate(4.31), rate(2089.3)]).toEqual(["4.3 /s", "2089 /s"]);
  });
});

test("every sum printed gives the number printed", () => {
  for (const s of every)
    for (const f of happensOf(s).formulas) {
      const [, left, right] = /^[λAN] = (.+) = ([\d.]+)(?: each second)?$/.exec(f.worked)!;
      const value = Number(
        new Function(
          `return ${left!.replace(/×/g, "*").replace(/÷/g, "/").replace(/½/g, "0.5")}`,
        )(),
      );
      expect(Math.abs(value / Number(right) - 1), f.worked).toBeLessThan(0.006);
    }
});

describe("puzzles", () => {
  test("the half-life is found from when the count rate has fallen to a quarter", () => {
    const p = DECAY_PUZZLES.find((x) => x.id === "source")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const secret of p.secrets) {
      const s = p.start(secret);
      const first = 25;
      const from = rateAt(s, first);
      let t = first;
      while (rateAt(s, t) > from / 4) t += 0.5;
      expect(Math.abs((t - first) / 2 - secret), String(secret)).toBeLessThan(p.within);
    }
  });

  test("the guesses are what the bench then does", () => {
    const [twice, two] = DECAY_PUZZLES;
    if (twice?.kind !== "guess" || two?.kind !== "guess") throw new Error("not guesses");
    expect(halfOf(twice.to)).toBe(halfOf(twice.from));
    expect(leftAt(two.to, 2 * halfOf(two.to)) / two.to.nuclei).toBeCloseTo(0.25, 1);
  });
});
