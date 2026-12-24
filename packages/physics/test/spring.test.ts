import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/spring.json";
import {
  dragged,
  joinSprings,
  springEnergy,
  springFollows,
  springMotion,
  springPeriod,
  springPeriodLight,
  springPeriodThird,
  springPull,
  springRate,
  springShares,
  springStretch,
  type LoadedSpring,
  type SpringJoin,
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

  test("two springs, joined either way and held back or not, go as they do link by link", () => {
    expect(fixture.joined.length).toBe(18);
    for (const c of fixture.joined) {
      const one = of({ ...c, decay: Infinity });
      const s = dragged(joinSprings(one, c.join as SpringJoin), c.drag);
      expect(springStretch(s, fixture.g)).toBeCloseTo(c.stretch, 9);
      expect(springStretch(s, fixture.g, 0.5)).toBeCloseTo(c.half, 9);
      const whole = springShares(s, fixture.g, c.pull, springMotion(s, c.pull, 0)).total;
      for (const p of c.points) {
        const now = springMotion(s, c.pull, p.t);
        // The chain's coils also shiver in quicker ways, which the model leaves out.
        expect(Math.abs(now.x - p.x) / c.pull).toBeLessThan(0.04);
        expect(Math.abs(now.x * springFollows(s, 0.5) - p.middle) / c.pull).toBeLessThan(0.08);
        const e = springShares(s, fixture.g, c.pull, now);
        for (const part of ["moving", "spring", "height", "heat"] as const)
          expect(Math.abs(e[part] - p[part]) / whole, `${part} ${p.t}`).toBeLessThan(0.02);
      }
    }
  });

  test("the spring pulls the load with its weight at rest, and by k times the way from there for a light one", () => {
    expect(springPull(of(), 9.8, { x: 0, v: 0, a: 0 })).toBeCloseTo(0.98, 12);
    const light = dragged(of({ springMass: 0, decay: Infinity }), 0.4);
    for (const t of [0, 0.1, 0.33]) {
      const now = springMotion(light, 0.03, t);
      expect(springPull(light, 9.8, now)).toBeCloseTo(0.98 - 25 * now.x, 9);
    }
  });

  test("the four shares of its energy always add up, and none is less than nothing", () => {
    for (const join of ["one", "series", "parallel"] as const)
      for (const drag of [0, 0.05, 0.4]) {
        const s = dragged(joinSprings(of(), join), drag);
        for (let t = 0; t < 5; t += 0.03) {
          const e = springShares(s, 9.80665, 0.05, springMotion(s, 0.05, t));
          expect(e.moving + e.spring + e.height + e.heat).toBeCloseTo(e.total, 12);
          for (const v of [e.moving, e.spring, e.height, e.heat]) expect(v).toBeGreaterThan(-1e-12);
        }
      }
  });

  test("what cannot be is refused", () => {
    expect(() => springRate(of({ load: 0 }))).toThrow(RangeError);
    expect(() => springStretch(of(), -1)).toThrow(RangeError);
    expect(() => springPeriod(of({ decay: 0.01 }))).toThrow(RangeError);
    expect(() => dragged(of(), -1)).toThrow(RangeError);
  });
});
