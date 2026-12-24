import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/pulled-trolley.json";
import {
  coastingLoss,
  pulledEnergy,
  pulledForces,
  pulledRun,
  pulledStays,
  type Trolley,
} from "../src";

const g = 9.80665;
const FREE = { wheels: 0, rubbing: 0, holding: 0 };

describe("a trolley pulled by a hanging mass", () => {
  test("goes as one with an equation for each body does, stepped through", () => {
    expect(fixture.cases).toHaveLength(18);
    for (const c of fixture.cases) {
      const name = JSON.stringify(c);
      const pull = { hanging: c.hanging, g };
      const run = pulledRun(c, pull, c);
      expect(run.how as string, name).toBe(c.how);
      expect(run.ends, name).toBeCloseTo(c.ends, 6);
      expect(run.fastest, name).toBeCloseTo(c.fastest, 6);
      expect(run.lands ?? 0, name).toBeCloseTo(c.lands, 6);
      expect(run.at(run.ends + 1).x, name).toBeCloseTo(c.x, 6);
      if (pulledStays(c, pull)) continue;
      const f = pulledForces(c, pull);
      expect(f.acceleration, name).toBeCloseTo(c.a, 6);
      expect(f.tension, name).toBeCloseTo(c.tension, 6);
    }
    expect(new Set(fixture.cases.map((c) => (c.lands ? c.how : "held")))).toEqual(
      new Set(["bottom", "stopped", "held"]),
    );
  });

  test("with nothing rubbing it is the school answer, and twice the force on the same total doubles it", () => {
    const of = (hanging: number) =>
      pulledForces({ ...FREE, mass: 0.8 - hanging }, { hanging, g }).acceleration;
    expect(of(0.1)).toBeCloseTo((0.1 * g) / 0.8, 12);
    expect(of(0.2) / of(0.1)).toBeCloseTo(2, 12);
  });

  test("the thread pulls with less than the hanging weight, and each body obeys its own law", () => {
    const num = (min: number, max: number) => fc.double({ min, max, noNaN: true });
    fc.assert(
      fc.property(num(0.3, 3), num(0.01, 1), num(0, 0.3), (mass, hanging, rubbing) => {
        const t: Trolley = { mass, wheels: 0.048, rubbing, holding: rubbing };
        const pull = { hanging, g };
        const f = pulledForces(t, pull);
        if (pulledStays(t, pull)) return f.tension === f.weight && f.friction <= f.most + 1e-12;
        const [a, m] = [f.acceleration, mass + 0.024];
        return (
          a > 0 &&
          f.tension < f.weight &&
          Math.abs(f.weight - f.tension - hanging * a) < 1e-9 &&
          Math.abs(f.tension - f.friction - m * a) < 1e-9
        );
      }),
    );
  });

  test("once the mass has landed nothing pulls: it keeps its speed, or friction alone stops it", () => {
    const place = { start: 0.3, landing: 0.95, bottom: 1.8 };
    const free = pulledRun({ ...FREE, mass: 0.7 }, { hanging: 0.1, g }, place);
    expect(free.at(free.lands! + 0.01).v).toBeCloseTo(free.fastest, 12);
    expect(free.at(free.ends - 1e-6).v).toBeCloseTo(free.fastest, 12);
    const rubs = { mass: 0.7, wheels: 0.048, rubbing: 0.12, holding: 0.13 };
    const run = pulledRun(rubs, { hanging: 0.1, g }, place);
    expect(run.how).toBe("stopped");
    const loss = coastingLoss(rubs, { hanging: 0.1, g });
    expect(run.at(run.ends).x).toBeCloseTo(0.95 + run.fastest ** 2 / (2 * loss), 9);
  });

  test("with nothing rubbing no energy is lost until the mass hits the floor with its own", () => {
    const [t, pull] = [
      { ...FREE, mass: 0.7 },
      { hanging: 0.1, g },
    ];
    const run = pulledRun(t, pull, { start: 0.3, landing: 0.95, bottom: 1.8 });
    const at = (time: number) => pulledEnergy(t, pull, run.at(time), 0.95).total;
    expect(at(0)).toBeCloseTo(0.1 * g * 0.65, 12);
    expect(at(run.lands! * 0.7)).toBeCloseTo(at(0), 12);
    expect(at(run.lands! + 0.1)).toBeCloseTo(at(0) - (0.1 * run.fastest ** 2) / 2, 12);
  });

  test("what cannot be is refused", () => {
    expect(() => pulledForces({ ...FREE, mass: 0 }, { hanging: 0.1, g })).toThrow(RangeError);
    expect(() => pulledForces({ ...FREE, mass: 1 }, { hanging: -1, g })).toThrow(RangeError);
    expect(() =>
      pulledRun({ ...FREE, mass: 1 }, { hanging: 0.1, g }, { start: 1, landing: 0.9, bottom: 2 }),
    ).toThrow(RangeError);
  });
});
