import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/ice-to-steam/happens";
import {
  beginsAt,
  bookBoils,
  bookOf,
  boils,
  degrees,
  dialOf,
  endOf,
  hottest,
  INITIAL,
  MASS,
  momentOf,
  needs,
  POWER,
  powerOf,
  START,
  type IceState,
} from "../src/app/simulations/ice-to-steam/model";
import { ICE_PUZZLES } from "../src/app/simulations/ice-to-steam/puzzles";
import { ICE_WALK } from "../src/app/simulations/ice-to-steam/walk";

const every: IceState[] = [POWER.min, 40, 50, 300, POWER.max].flatMap((power) =>
  [MASS.min, MASS.max].flatMap((mass) =>
    [START.min, START.max].flatMap((start) =>
      [true, false].map((lagged) => ({ power, mass, start, lagged })),
    ),
  ),
);

describe("the heating curve", () => {
  test("never goes down, and stands still at 0 °C and 100 °C while heat goes in", () => {
    for (const s of every) {
      const end = endOf(s);
      expect(Number.isFinite(end), JSON.stringify(s)).toBe(true);
      let was = s.start;
      for (let i = 0; i <= 200; i += 1) {
        const m = momentOf(s, (end * i) / 200);
        expect(m.temperature).toBeGreaterThanOrEqual(was - 1e-9);
        expect(m.temperature).toBeLessThanOrEqual(100);
        if (m.stage === "melting") expect(m.temperature).toBe(0);
        if (m.stage === "boiling") expect(m.temperature).toBe(100);
        was = m.temperature;
      }
    }
  });

  test("a weak heater stops where the room takes all it gives; wrapped up it can boil", () => {
    const weak = { ...INITIAL, power: 40 };
    expect(boils(weak)).toBe(false);
    expect(boils({ ...weak, power: 50 })).toBe(true);
    expect(boils({ ...weak, lagged: true })).toBe(true);
    const lower = { ...INITIAL, power: 30 };
    expect(hottest(lower)).toBeCloseTo(20 + 30 / 0.55, 10);
    // It says that it has stopped only once the thermometer shows it, to a tenth of a degree.
    for (const s of every.filter((x) => !boils(x) || x === lower))
      expect(hottest(s) - momentOf(s, endOf(s)).temperature).toBeLessThan(0.1);
  });

  test("the textbook's curve gets there first when it is hot, by Q ÷ P", () => {
    const n = needs(INITIAL);
    expect((n.ice + n.melting + n.water) / 0.3 / 60).toBeCloseTo(bookBoils(INITIAL), 10);
    expect(bookOf(INITIAL, bookBoils(INITIAL) + 0.01).stage).toBe("boiling");
    expect(beginsAt(INITIAL, "boiling")).toBeGreaterThan(bookBoils(INITIAL));
  });

  test("the formula holds for a strong heater and breaks for a weak one", () => {
    const gap = (p: number) => ICE_WALK.at(INITIAL, p).full - ICE_WALK.at(INITIAL, p).formula;
    expect(gap(2000)).toBeLessThan(0.05);
    expect(gap(300)).toBeLessThan(0.5);
    expect(gap(100)).toBeGreaterThan(1);
  });

  test("the dial goes from one end of the range to the other, and nothing shows as −0.0", () => {
    expect([dialOf(POWER.min), dialOf(POWER.max)]).toEqual([0, 1]);
    expect(powerOf(dialOf(300))).toBeCloseTo(300, 9);
    expect(degrees(-0.01)).toBe("0.0 °C");
  });
});

test("every sum printed gives the number printed", () => {
  for (const s of every)
    for (const f of happensOf(s).formulas) {
      const [, left, right] = /^Q = (.+) = ([\d.]+) kJ$/.exec(f.worked)!;
      const value = Number(new Function(`return ${left!.replace(/×/g, "*")}`)());
      expect(Math.abs(value - Number(right)), f.worked).toBeLessThanOrEqual(0.051);
    }
});

describe("puzzles", () => {
  test("the ice is weighed by how long the flat part lasts, read to a tenth of a minute", () => {
    const p = ICE_PUZZLES.find((x) => x.id === "ice")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const mass of p.secrets) {
      const s = p.start(mass);
      const flat = beginsAt(s, "water") - beginsAt(s, "melting");
      for (const read of [flat - 0.1, flat, flat + 0.1])
        expect(Math.abs((300 * 60 * read) / 334 - mass), String(mass)).toBeLessThan(p.within);
    }
  });

  test("the guesses are what the bench then does", () => {
    const [stronger, wrapped] = ICE_PUZZLES;
    if (stronger?.kind !== "guess" || wrapped?.kind !== "guess") throw new Error("not guesses");
    const flat = (s: IceState) => beginsAt(s, "water") - beginsAt(s, "melting");
    expect(flat(stronger.to) / flat(stronger.from)).toBeCloseTo(0.5, 1);
    expect(beginsAt(wrapped.to, "boiling")).toBeLessThan(beginsAt(wrapped.from, "boiling"));
  });
});
