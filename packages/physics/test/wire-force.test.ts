import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/wire-force.json";
import { magnetField, straightForce, wireForce, type PoleMagnets } from "../src";

const M: PoleMagnets = { length: 0.06, height: 0.04, depth: 0.012, gap: 0.03, remanence: 0.4 };

describe("the force on a wire between two magnets", () => {
  test("agrees with Biot–Savart over the current round each magnet", () => {
    for (const c of fixture.cases) {
      const middle = magnetField(c.magnets, 0, 0, 0).y;
      for (const f of c.field) {
        const [x, y, z] = f.at as [number, number, number];
        const b = magnetField(c.magnets, x, y, z);
        for (const [mine, its] of [
          [b.x, f.b[0]!],
          [b.y, f.b[1]!],
          [b.z, f.b[2]!],
        ] as const)
          expect(Math.abs(mine - its), `gap ${c.magnets.gap}`).toBeLessThan(1e-5 * middle);
      }
      for (const f of c.forces)
        expect(Math.abs(wireForce(c.magnets, f.wire, 1, f.angle) - f.force)).toBeLessThan(
          1e-5 * middle * f.wire,
        );
    }
  });

  test("a short wire obeys F = BIL sin θ; one longer than the poles falls short of it", () => {
    const b = magnetField(M, 0, 0, 0).y;
    const share = (wire: number, angle: number) =>
      wireForce(M, wire, 3, angle) / straightForce(b, 3, wire, angle);
    expect(share(0.01, Math.PI / 2)).toBeCloseTo(1, 2);
    expect(share(0.01, 0.6)).toBeCloseTo(1, 1);
    expect(share(0.1, Math.PI / 2)).toBeLessThan(0.8);
    // Past the poles there is still some field: more than if it stopped at their edges.
    const [inside, all] = [0.06, 0.1].map((w) => wireForce(M, w, 1, Math.PI / 2));
    expect(all! / inside!).toBeGreaterThan(1.05);
  });

  test("turning the current round turns the force round, and along the field there is none", () => {
    expect(wireForce(M, 0.04, -2, 1)).toBeCloseTo(-wireForce(M, 0.04, 2, 1), 15);
    expect(Math.abs(wireForce(M, 0.02, 5, 0))).toBeLessThan(1e-15);
  });

  test("the field has no source between the magnets, and none is made there", () => {
    const h = 1e-5;
    const at = (x: number, y: number, z: number) => magnetField(M, x, y, z);
    const [x, y, z] = [0.021, 0.006, 0.012];
    const divergence =
      (at(x + h, y, z).x -
        at(x - h, y, z).x +
        at(x, y + h, z).y -
        at(x, y - h, z).y +
        at(x, y, z + h).z -
        at(x, y, z - h).z) /
      (2 * h);
    expect(Math.abs(divergence)).toBeLessThan(1e-4);
  });
});
