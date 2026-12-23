import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/spring.json";
import {
  springEnergy,
  springMotion,
  springPeriod,
  springPeriodLight,
  springPeriodThird,
  springRate,
  springStretch,
  type LoadedSpring,
} from "../src";

const of = (over: Partial<LoadedSpring> = {}): LoadedSpring => ({
  load: 0.1,
  stiffness: 25,
  springMass: 0.02,
  decay: 40,
  ...over,
});

describe("a load on a spring", () => {
  test("bounces and hangs as a chain of 2,000 small masses does", () => {
    expect(fixture.cases.length).toBe(36);
    for (const c of fixture.cases) {
      const s = of({ ...c, decay: Infinity });
      expect(Math.abs(springRate(s) / c.rate - 1)).toBeLessThan(1e-6);
      expect(springStretch(s, fixture.g)).toBeCloseTo(c.stretch, 9);
    }
  });

  test("moves after release as the integrated motion does, for five seconds", () => {
    const { points, pull, ...spring } = fixture.motion;
    for (const p of points) {
      const now = springMotion(spring, pull, p.t);
      expect(Math.abs(now.x - p.x)).toBeLessThan(1e-7);
      expect(Math.abs(now.v - p.v)).toBeLessThan(2e-6);
    }
  });

  test("a spring that weighs nothing, in no air, keeps the school formula exactly", () => {
    const s = of({ springMass: 0, decay: Infinity });
    expect(springPeriod(s)).toBeCloseTo(springPeriodLight(0.1, 25), 12);
    expect(springPeriodLight(0.1, 25)).toBeCloseTo(0.39738, 5);
    expect(springMotion(s, 0.03, springPeriod(s) / 2).x).toBeCloseTo(0.03, 12);
  });

  test("a third of the spring's mass is always a little too quick, by under 1% for a spring no heavier than its load", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.05, max: 0.4, noNaN: true }),
        fc.double({ min: 15, max: 40, noNaN: true }),
        fc.double({ min: 0.001, max: 0.05, noNaN: true }),
        (load, stiffness, springMass) => {
          const exact = springPeriod(of({ load, stiffness, springMass, decay: Infinity }));
          const third = springPeriodThird(load, stiffness, springMass);
          expect(exact).toBeGreaterThan(springPeriodLight(load, stiffness));
          // Worst where they weigh the same: θ tan θ = 1 gives 0.66%.
          expect(exact / third).toBeGreaterThan(1);
          expect(exact / third).toBeLessThan(1.01);
        },
      ),
    );
  });

  test("the pull does not change the time, and the energy only ever falls", () => {
    const s = of();
    const T = springPeriod(s);
    for (const pull of [0.01, 0.05]) expect(springMotion(s, pull, T).v).toBeCloseTo(0, 12);
    let last = Infinity;
    for (let t = 0; t < 5; t += 0.01) {
      const { total } = springEnergy(s, springMotion(s, 0.03, t));
      expect(total).toBeLessThanOrEqual(last + 1e-15);
      last = total;
    }
    expect(springEnergy(s, springMotion(s, 0.03, 0)).total).toBeCloseTo(0.5 * 25 * 0.03 ** 2, 12);
  });

  test("the acceleration is the rate of change of the speed", () => {
    const s = of();
    const h = 1e-6;
    for (const t of [0.1, 0.37, 2.2]) {
      const slope = (springMotion(s, 0.03, t + h).v - springMotion(s, 0.03, t - h).v) / (2 * h);
      expect(springMotion(s, 0.03, t).a).toBeCloseTo(slope, 5);
    }
  });

  test("what cannot be is refused", () => {
    expect(() => springRate(of({ load: 0 }))).toThrow(RangeError);
    expect(() => springStretch(of(), -1)).toThrow(RangeError);
    expect(() => springPeriod(of({ decay: 0.01 }))).toThrow(RangeError);
  });
});
