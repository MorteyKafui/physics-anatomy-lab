import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/collision.json";
import {
  afterBump,
  apartRun,
  bumpPush,
  centreOfMass,
  gliderRun,
  movingEnergy,
  pushedApart,
  springPush,
} from "../src";

type Two = readonly [number, number];
const G = 9.80665;
const two = (a: readonly number[]) => a as unknown as Two;
const track = { from: -10, to: 10, drag: 0.004, tilt: 0, g: G };

describe("two gliders that meet", () => {
  test("meet when, and go on as, the gliders with real bumpers do", () => {
    expect(fixture.cases).toHaveLength(54);
    expect(fixture.cases.some((c) => c.meets === null)).toBe(true);
    for (const c of fixture.cases) {
      const run = gliderRun(
        { masses: two(c.masses) },
        { ...track, tilt: c.tilt },
        {
          places: two(c.places),
          speeds: two(c.speeds),
          length: c.length,
          giveBack: c.give_back,
        },
      );
      const name = JSON.stringify(c);
      if (c.meets === null) expect(run.meets, name).toBeUndefined();
      else expect(Math.abs(run.meets! - c.meets), name).toBeLessThan(1e-6);
      const now = run.at(c.seconds);
      // Real bumpers take about a millisecond, and are squeezed a fraction of a millimetre.
      for (const i of [0, 1]) {
        expect(Math.abs(now.v[i]! - c.v[i]!), name).toBeLessThan(5e-4);
        expect(Math.abs(now.x[i]! - c.x[i]!), name).toBeLessThan(1.5e-3);
      }
    }
  });

  test("whatever they are, momentum is kept, and energy is never made", () => {
    const mass = fc.double({ min: 0.05, max: 2, noNaN: true });
    const speed = fc.double({ min: -2, max: 2, noNaN: true });
    fc.assert(
      fc.property(
        mass,
        mass,
        speed,
        speed,
        fc.double({ min: 0, max: 1, noNaN: true }),
        (m1, m2, v1, v2, e) => {
          const [a, b] = afterBump([m1, m2], [v1, v2], e);
          const energy = (u: number, v: number) => movingEnergy(m1, u) + movingEnergy(m2, v);
          return (
            Math.abs(m1 * a + m2 * b - m1 * v1 - m2 * v2) < 1e-12 &&
            Math.abs(b - a - e * (v1 - v2)) < 1e-12 &&
            energy(a, b) <= energy(v1, v2) + 1e-12 &&
            (e < 1 || Math.abs(energy(a, b) - energy(v1, v2)) < 1e-12)
          );
        },
      ),
    );
  });

  test("equal gliders off perfect bumpers swap speeds, and velcro shares one", () => {
    expect(afterBump([0.2, 0.2], [0.5, 0], 1)).toEqual([0, 0.5]);
    const [a, b] = afterBump([0.2, 0.3], [0.5, 0], 0);
    expect(a).toBeCloseTo(0.2, 12);
    expect(b).toBe(a);
  });

  test("a run ends where a glider reaches the end of the track, before they meet or after", () => {
    const short = { ...track, from: 0, to: 2, drag: 0 };
    const go = (speeds: Two) =>
      gliderRun({ masses: [0.2, 0.2] }, short, {
        places: [0.35, 1.15],
        speeds,
        length: 0.13,
        giveBack: 1,
      });
    const hit = go([0.5, 0]);
    expect(hit.meets).toBeCloseTo(0.67 / 0.5, 9);
    expect(hit.ends).toBeCloseTo(0.67 / 0.5 + 0.85 / 0.5, 6);
    expect(go([0, 0.5]).meets).toBeUndefined();
    expect(go([0, 0.5]).ends).toBeCloseTo(1.7, 6);
    expect(go([0, 0]).ends).toBe(Infinity);
  });

  test("a tilt pulls both along, and drag slows them", () => {
    const start = { places: [0.35, 1.15] as Two, speeds: [0, 0] as Two, length: 0.13, giveBack: 1 };
    const tilted = gliderRun({ masses: [0.2, 0.4] }, { ...track, drag: 0, tilt: 0.002 }, start);
    for (const v of tilted.at(2).v) expect(v).toBeCloseTo(G * 0.002 * 2, 12);
    const dragged = gliderRun({ masses: [0.2, 0.4] }, track, { ...start, speeds: [0, 0.5] });
    expect(dragged.at(5).v[1]).toBeCloseTo(0.5 * Math.exp(-0.05), 10);
  });
});

describe("the push between them", () => {
  test("is as hard, as long and as much as when it is followed step by step", () => {
    expect(fixture.pushes).toHaveLength(12);
    for (const c of fixture.pushes) {
      const masses = two(c.masses);
      const energy = (c.stiffness * c.squeezed ** 2) / 2;
      const now = c.squeezed
        ? springPush(masses, energy, c.stiffness)
        : bumpPush(masses, c.closing, c.give_back, c.stiffness);
      const name = JSON.stringify(c);
      for (const key of ["most", "lasts", "impulse"] as const)
        expect(now[key] / c[key], `${key} ${name}`).toBeCloseTo(1, 5);
      expect(Math.abs(now.when - c.when), name).toBeLessThan(1e-7);
      // Its size added up over its time is the momentum that changes hands.
      const steps = 4000;
      let sum = 0;
      for (let i = 0; i < steps; i++) sum += now.at(((i + 0.5) * now.lasts) / steps);
      expect((sum * now.lasts) / steps / now.impulse, name).toBeCloseTo(1, 4);
      const after = c.squeezed
        ? pushedApart(masses, [0, 0], energy)
        : afterBump(masses, [c.closing, 0], c.give_back);
      expect(after[1] * masses[1], name).toBeCloseTo(now.impulse, 9);
    }
  });

  test("a spring let go between two at rest gives them equal and opposite momenta", () => {
    const start = { places: [0.92, 1.08] as Two, length: 0.16, energy: 0.03, burn: 0.5 };
    const level = { ...track, from: 0.08, to: 1.92, drag: 0 };
    const run = apartRun({ masses: [0.6, 0.2] }, level, start);
    expect(run.at(0.4)).toEqual({ x: [0.92, 1.08], v: [0, 0] });
    const [v1, v2] = run.after;
    expect(0.6 * v1 + 0.2 * v2).toBeCloseTo(0, 12);
    expect(movingEnergy(0.6, v1) + movingEnergy(0.2, v2)).toBeCloseTo(0.03, 12);
    expect(run.ends).toBeCloseTo(0.5 + 0.84 / v2, 6);
    // Where they balance has not moved.
    const { x } = run.at(run.ends);
    expect(centreOfMass([0.6, 0.2], x)).toBeCloseTo(0.96, 9);
  });

  test("where they balance moves steadily through a bump, whatever the bumpers", () => {
    for (const giveBack of [0, 0.5, 1]) {
      const run = gliderRun(
        { masses: [0.4, 0.2] },
        { ...track, drag: 0 },
        { places: [0.35, 1.15], speeds: [0.5, -0.1], length: 0.13, giveBack },
      );
      const at = (t: number) => centreOfMass([0.4, 0.2], run.at(t).x);
      for (const t of [0.5, 1.5, 2.5]) expect(at(t) - at(0)).toBeCloseTo(0.3 * t, 9);
    }
  });

  test("what cannot be is refused", () => {
    expect(() => bumpPush([0.2, 0.2], -1, 1, 100)).toThrow(RangeError);
    expect(() => springPush([0.2, 0.2], -1, 100)).toThrow(RangeError);
    expect(() => pushedApart([0, 0.2], [0, 0], 1)).toThrow(RangeError);
  });
});
