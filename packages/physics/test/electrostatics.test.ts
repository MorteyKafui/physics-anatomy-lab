import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/electrostatics.json";
import {
  chargedPlates,
  chargedSpheres,
  COULOMB,
  coulombForce,
  EPSILON_0,
  forceOn,
  plateField,
  pointField,
  surfaceCharge,
} from "../src";

const near = (a: number, b: number, within: number, what: string) =>
  expect(Math.abs(a - b), `${what}: ${a} for ${b}`).toBeLessThanOrEqual(within);

describe("charged spheres", () => {
  test("agree with multipoles fitted to every sphere's surface, close together and far apart", () => {
    for (const set of fixture.spheres) {
      const c = chargedSpheres(set.spheres, 1);
      const share = set.spheres.length > 2 ? 3e-3 : 1e-3;
      const size = Math.max(...set.spheres.map((s) => Math.abs(s.q)));
      for (const p of set.points) {
        const f = pointField(c.all, p.x, p.y);
        near(f.ex / COULOMB, p.ex, share * size, `${set.name} Ex`);
        near(f.ey / COULOMB, p.ey, share * size, `${set.name} Ey`);
        near(f.v / COULOMB, p.v, share * size, `${set.name} V`);
      }
      for (const [i, [fx, fy]] of set.forces.entries()) {
        const f = forceOn(c, i);
        near(f.fx / COULOMB, fx!, 2 * share * size ** 2, `${set.name} force`);
        near(f.fy / COULOMB, fy!, 2 * share * size ** 2, `${set.name} force`);
      }
    }
  });

  test("one alone is a point at its centre: E = kQ ÷ r² and V = kQ ÷ r", () => {
    const c = chargedSpheres([{ x: 0, y: 0, q: 5e-9 }], 0.02);
    const f = pointField(c.all, 0.1, 0);
    expect(f.ex).toBeCloseTo((8.9875517862e9 * 5e-9) / 0.01, 5);
    expect(f.v).toBeCloseTo((8.9875517862e9 * 5e-9) / 0.1, 6);
    expect(surfaceCharge(c, 0, 1)).toBeCloseTo(5e-9 / (4 * Math.PI * 0.02 ** 2), 12);
  });

  test("the metal is all at one potential, and each keeps its own charge", () => {
    const set = [
      { x: 0, y: 0, q: 8e-9 },
      { x: 0.046, y: 0, q: -3e-9 },
    ];
    const c = chargedSpheres(set, 0.02);
    for (const [i, s] of set.entries()) {
      const volts = Array.from({ length: 12 }, (_, k) => {
        const a = (k * Math.PI) / 6;
        return pointField(c.all, s.x + 0.02 * Math.cos(a), s.y + 0.02 * Math.sin(a)).v;
      });
      // Of some thousands of volts.
      expect(Math.max(...volts) - Math.min(...volts)).toBeLessThan(0.05);
      expect(c.inside[i]!.reduce((sum, p) => sum + p.q, 0)).toBeCloseTo(s.q, 16);
    }
  });

  test("far apart they obey Coulomb's law; a small like charge close to a large one is pulled in", () => {
    const pair = (q1: number, q2: number, apart: number) =>
      forceOn(
        chargedSpheres(
          [
            { x: 0, y: 0, q: q1 },
            { x: apart, y: 0, q: q2 },
          ],
          0.02,
        ),
        1,
      ).fx;
    expect(pair(5e-9, 5e-9, 1) / coulombForce(5e-9, 5e-9, 1)).toBeCloseTo(1, 3);
    expect(pair(1e-8, 1e-9, 0.3)).toBeGreaterThan(0);
    expect(pair(1e-8, 1e-9, 0.045)).toBeLessThan(0);
  });

  test("spheres that touch are refused, and no charge makes no field", () => {
    const at = (x: number, q: number) => ({ x, y: 0, q });
    expect(() => chargedSpheres([at(0, 1), at(0.04, 1)], 0.02)).toThrow(RangeError);
    expect(chargedSpheres([at(0, 0), at(0.1, 0)], 0.02).all).toEqual([]);
  });
});

describe("charged plates", () => {
  test("agree with a Chebyshev series that is exact at the edges", () => {
    for (const set of fixture.plates) {
      const p = chargedPlates(set.width, set.gap, set.volts);
      const even = set.volts / set.gap;
      for (const at of set.points) {
        const f = plateField(p, at.x, at.y);
        near(f.ex, at.ex, 4e-3 * even, `gap ${set.gap} at ${at.x}, ${at.y} Ex`);
        near(f.ey, at.ey, 4e-3 * even, `gap ${set.gap} at ${at.x}, ${at.y} Ey`);
        near(f.v, at.v, 2e-3 * set.volts, `gap ${set.gap} at ${at.x}, ${at.y} V`);
      }
    }
  });

  test("the middle has E = V ÷ d, with a little over ε₀E on each square metre, and each plate its own volts", () => {
    const p = chargedPlates(0.2, 0.02, 1000);
    expect(plateField(p, 0, 0).ex / 50_000).toBeCloseTo(1, 3);
    // A little of it is on the outer face, which this counts too.
    const share = p.strips[24]!.sigma / (EPSILON_0 * 50_000);
    expect(share).toBeGreaterThan(1);
    expect(share).toBeLessThan(1.08);
    for (const y of [0, 0.03, -0.07]) expect(plateField(p, -0.01, y).v).toBeCloseTo(500, 0);
  });
});
