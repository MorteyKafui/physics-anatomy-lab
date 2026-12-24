import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/collision.json";
import { afterBump, gliderRun, movingEnergy } from "../src";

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
