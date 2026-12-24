import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/trolley.json";
import {
  trolleyAcceleration,
  trolleyEnergy,
  trolleyForces,
  trolleyRun,
  trolleyStays,
  type Ramp,
  type Trolley,
  type TrolleyWay,
} from "../src";

const G = 9.80665;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const smooth: Trolley = { mass: 0.5, wheels: 0, rubbing: 0, holding: 0 };
const real: Trolley = { mass: 0.5, wheels: 0.048, rubbing: 0.003, holding: 0.003 };
const at = (deg: number): Ramp => ({ slope: (deg * Math.PI) / 180, g: G });
const ENDS = { top: 0.15, bottom: 1.85 };

describe("a trolley on a ramp", () => {
  test("ends where, when and how the stepped model says, let go or pushed", () => {
    expect(fixture.cases).toHaveLength(36);
    expect(new Set(fixture.cases.map((c) => c.how))).toEqual(new Set(["bottom", "top", "stopped"]));
    for (const c of fixture.cases) {
      const run = trolleyRun(c, { slope: c.slope, g: G }, c);
      expect(run.how as string).toBe(c.how);
      if (c.ends) expect(rel(run.ends, c.ends)).toBeLessThan(1e-7);
      expect(run.at(run.ends).x).toBeCloseTo(c.x, 7);
      if (c.how !== "stopped")
        expect(Math.abs(run.at(run.ends * (1 - 1e-9)).v)).toBeCloseTo(c.speed, 6);
    }
  });

  test("with nothing in its way it is g sin θ, whatever its mass", () => {
    for (const mass of [0.1, 0.5, 5])
      expect(trolleyAcceleration({ ...smooth, mass }, at(10))).toBeCloseTo(
        G * Math.sin(Math.PI / 18),
        12,
      );
  });

  test("a rolling disc keeps two thirds of it", () => {
    const disc = { ...smooth, wheels: 0.5 };
    expect(trolleyAcceleration(disc, at(10))).toBeCloseTo((G * Math.sin(Math.PI / 18) * 2) / 3, 12);
  });

  test("friction helps to stop it going up and holds it back coming down", () => {
    const pad = { ...real, rubbing: 0.12, holding: 0.15 };
    expect(trolleyAcceleration(pad, at(12), true)).toBeGreaterThan(
      trolleyAcceleration(pad, at(12)),
    );
    expect(trolleyStays(pad, at(8))).toBe(true);
    expect(trolleyStays(pad, at(9))).toBe(false);
  });

  test("every force agrees with the independent model, and together they make m a", () => {
    expect(fixture.forces).toHaveLength(27);
    for (const f of fixture.forces) {
      const t = { ...f, holding: 1 };
      const got = trolleyForces(t, { slope: f.slope, g: G }, f.way as TrolleyWay);
      for (const part of ["normal", "friction", "grip", "acceleration"] as const)
        expect(got[part], `${f.way} ${part}`).toBeCloseTo(f[part], 10);
      expect(got.along + got.friction + got.grip).toBeCloseTo(got.resultant, 12);
      expect(Math.hypot(got.along, got.into)).toBeCloseTo(got.weight, 12);
    }
  });

  test("it stays exactly as long as friction can hold the pull down the slope", () => {
    const pad = { ...real, rubbing: 0.2, holding: 0.3 };
    for (let deg = 1; deg <= 25; deg += 0.5) {
      const f = trolleyForces(pad, at(deg), "still");
      expect(trolleyStays(pad, at(deg))).toBe(-f.friction <= f.most);
    }
  });

  test("its place, speed and acceleration belong together all the way", () => {
    const run = trolleyRun(real, at(6), { ...ENDS, start: 1.5, push: 1 });
    const h = 1e-5;
    for (let t = h; t < run.ends - h; t += 0.0371) {
      if (Math.abs(t - run.turns!) < 2 * h) continue;
      const [a, b, c] = [run.at(t - h), run.at(t), run.at(t + h)];
      expect((c.x - a.x) / (2 * h)).toBeCloseTo(b.v, 6);
      expect((c.v - a.v) / (2 * h)).toBeCloseTo(b.a, 6);
    }
  });

  test("it only loses energy, and with nothing rubbing it keeps it all", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 20, noNaN: true }),
        fc.double({ min: 0, max: 0.9, noNaN: true }),
        fc.boolean(),
        (deg, push, rubs) => {
          const t = rubs ? real : { ...smooth, wheels: 0.1 };
          const run = trolleyRun(t, at(deg), { ...ENDS, start: 1.5, push });
          const total = (s: number) => trolleyEnergy(t, at(deg), run.at(s), ENDS.bottom).total;
          let before = total(0);
          for (let i = 1; i < 40; i++) {
            const now = total((run.ends * i) / 40);
            if (rubs ? now > before + 1e-12 : Math.abs(now - before) > 1e-9) return false;
            before = now;
          }
          return true;
        },
      ),
    );
  });
});
