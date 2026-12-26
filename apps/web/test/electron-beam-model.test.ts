import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/electron-beam/happens";
import {
  balanceOf,
  CHARGE,
  dialOf,
  electricOf,
  fromDial,
  GUN,
  INITIAL,
  isOf,
  magneticOf,
  MASS,
  millimetres,
  pathOf,
  radiusOf,
  riseOf,
  speedOf,
  straightSpeed,
  type BeamState,
} from "../src/app/simulations/electron-beam/model";
import { BEAM_PUZZLES } from "../src/app/simulations/electron-beam/puzzles";
import { BEAM_WALK } from "../src/app/simulations/electron-beam/walk";

const every: BeamState[] = [0.5, 1.3, 3, 5].flatMap((gun) =>
  [-2, -0.6, 0, 1].flatMap((plates) =>
    [-0.4, -0.12, 0, 0.2].map((current) => ({ gun, plates, current })),
  ),
);

describe("the beam", () => {
  test("stays between the plates, begins in the middle and ends on the screen or a plate", () => {
    for (const s of every) {
      const { points, stopped } = pathOf(s);
      expect(points[0]).toEqual([0, 0]);
      for (const [x, y] of points) {
        expect(Math.abs(y), JSON.stringify(s)).toBeLessThanOrEqual(25.0001);
        expect(x).toBeLessThanOrEqual(100.0001);
        expect(x).toBeGreaterThanOrEqual(-0.0001);
      }
      expect(points.at(-1)![0] > 99.999).toBe(!stopped);
    }
  });

  test("goes up with the upper plate positive, down with the current, and the mirror image back", () => {
    expect(riseOf(INITIAL)).toBeGreaterThan(5);
    expect(riseOf({ ...INITIAL, plates: 0, current: 0.1 })).toBeLessThan(-5);
    for (const s of every)
      expect(riseOf({ ...s, plates: -s.plates, current: -s.current })).toBeCloseTo(-riseOf(s), 9);
  });

  test("bends half as much for twice the volts, and round a circle with the coils", () => {
    const twice = { ...INITIAL, gun: 2 * INITIAL.gun };
    expect(riseOf(INITIAL) / riseOf(twice)).toBeCloseTo(2, 1);
    const coils = { ...INITIAL, plates: 0, current: 0.12 };
    const r = radiusOf(coils) * 1000;
    for (const [x, y] of pathOf(coils).points.slice(0, -1))
      expect(Math.hypot(x, y + r)).toBeCloseTo(r, 6);
  });

  test("goes straight at the balance, where E ÷ B is its speed", () => {
    for (const gun of [1, 2, 4]) {
      const s = { gun, plates: 0, current: 0.15 };
      const balanced = { ...s, plates: balanceOf(s) };
      expect(Math.abs(riseOf(balanced))).toBeLessThan(1e-6);
      expect(straightSpeed(balanced) / speedOf(s)).toBeCloseTo(1, 12);
      expect(isOf(balanced)).toBe("balanced");
      // And e/m comes out of it as it is, but for the little that relativity makes of it here.
      const ratio = straightSpeed(balanced) ** 2 / (2 * gun * 1e3);
      expect(ratio / (CHARGE / MASS)).toBeCloseTo(1, 1);
    }
  });

  test("the formula holds in this tube and breaks for a strong gun", () => {
    const gap = (kv: number) => BEAM_WALK.at(INITIAL, kv).formula - BEAM_WALK.at(INITIAL, kv).full;
    expect(gap(GUN.max)).toBeLessThan(1);
    expect(gap(100)).toBeGreaterThan(5);
    expect(BEAM_WALK.at(INITIAL, 1000).full).toBeLessThan(100);
  });

  test("the dials go round and back, and nothing shows as −0.0", () => {
    for (const id of ["gun", "plates", "current"] as const)
      expect(fromDial(id, dialOf(INITIAL, id))).toBeCloseTo(INITIAL[id], 12);
    expect(millimetres(-0.01)).toBe("0.0 mm");
  });
});

test("every sum printed gives the number printed", () => {
  for (const s of every)
    for (const f of happensOf(s).formulas) {
      const [, left, right] = /^[vF] = (.+) = ([\d.]+) × 10[⁷⁻¹⁵]+ (?:m\/s|N)$/.exec(f.worked)!;
      const sum = left!.replace(/×/g, "*").replace("√(", "Math.sqrt(");
      const value = Number(new Function(`return ${sum}`)());
      expect(Math.abs(value - Number(right)), f.worked).toBeLessThanOrEqual(0.0051 + value / 500);
    }
});

describe("puzzles", () => {
  test("the gun's volts are found by balancing, to a step of the plates and what is shown", () => {
    const p = BEAM_PUZZLES.find((x) => x.id === "gun")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const secret of p.secrets) {
      const start = p.start(secret);
      const steps = Array.from({ length: 41 }, (_, i) => i * 0.05);
      const plates = steps.reduce((best, v) =>
        Math.abs(riseOf({ ...start, plates: v })) < Math.abs(riseOf({ ...start, plates: best }))
          ? v
          : best,
      );
      const s = { ...start, plates };
      const e = Number((electricOf(s) / 1e3).toFixed(1));
      const b = Number((magneticOf(s) * 1e3).toFixed(2));
      const found = (e / b) ** 2 / 351.8;
      expect(Math.abs(found - secret), String(secret)).toBeLessThan(p.within);
    }
  });

  test("the guesses are what the bench then does", () => {
    const [faster, speed] = BEAM_PUZZLES;
    if (faster?.kind !== "guess" || speed?.kind !== "guess") throw new Error("not guesses");
    expect(riseOf(faster.to)).toBeLessThan(riseOf(faster.from));
    expect(speedOf(speed.to)).toBe(speedOf(speed.from));
  });
});
