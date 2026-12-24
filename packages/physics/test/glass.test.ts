import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/glass.json";
import {
  apparentDepth,
  blockShift,
  criticalAngle,
  leastDeviation,
  prismDeviation,
  reflectedShare,
  refractedAngle,
  refractiveIndex,
  throughDish,
  traceThrough,
  type Beam,
  type Clear,
  type Outline,
  type Spot,
} from "../src";

const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const turn = (deg: number): Spot => [
  Math.sin((deg * Math.PI) / 180),
  -Math.cos((deg * Math.PI) / 180),
];

describe("clear materials", () => {
  test("their indices agree with the independent formula, and with the makers' own figures", () => {
    for (const i of fixture.index)
      expect(rel(refractiveIndex(i.material as Clear, i.nm), i.index)).toBeLessThan(1e-12);
    // In yellow light: Schott's data sheets, and the usual figures for acrylic and water.
    for (const [m, n] of [
      ["crown", 1.5168],
      ["flint", 1.7847],
      ["acrylic", 1.49],
      ["water", 1.333],
    ] as const)
      expect(refractiveIndex(m, 587.6)).toBeCloseTo(n, 2);
  });

  test("violet is bent more than red, and most of all by flint glass", () => {
    const spread = (m: Clear) => refractiveIndex(m, 410) - refractiveIndex(m, 700);
    for (const m of ["crown", "acrylic", "water"] as const) {
      expect(spread(m)).toBeGreaterThan(0);
      expect(spread("flint")).toBeGreaterThan(3 * spread(m));
    }
  });
});

describe("a flat face", () => {
  test("bends, reflects and shifts a ray as least time and matched fields say", () => {
    for (const s of fixture.surface) {
      expect(rel(refractedAngle(s.angle, 1, s.index)!, s.inside)).toBeLessThan(1e-6);
      expect(rel(reflectedShare(s.angle, 1, s.index), s.reflected)).toBeLessThan(1e-9);
      expect(rel(blockShift(s.index, 64, s.angle), s.shift)).toBeLessThan(1e-6);
      expect(rel(apparentDepth(s.index, 64, s.angle), s.depth)).toBeLessThan(1e-6);
    }
  });

  test("past the critical angle nothing gets through, and just before it a little does", () => {
    const c = criticalAngle(1.5);
    expect(c).toBeCloseTo(41.81, 2);
    expect(refractedAngle(c + 0.01, 1.5, 1)).toBeUndefined();
    expect(reflectedShare(c + 0.01, 1.5, 1)).toBe(1);
    expect(refractedAngle(c - 0.01, 1.5, 1)).toBeGreaterThan(88);
  });
});

describe("something other than air round the glass", () => {
  test("in water a block bends a ray by the ratio of the two indices", () => {
    for (const s of fixture.in_water) {
      expect(rel(refractedAngle(s.angle, s.water, s.index)!, s.inside)).toBeLessThan(1e-6);
      expect(rel(refractedAngle(s.angle, 1, s.index / s.water)!, s.inside)).toBeLessThan(1e-6);
    }
    // Water in water is not there at all.
    expect(reflectedShare(50, 1.333, 1.333)).toBeCloseTo(0, 12);
    expect(refractedAngle(50, 1.333, 1.333)).toBeCloseTo(50, 12);
  });

  test("a round dish sends a ray on as the wave's own spacing says", () => {
    for (const d of fixture.dish) {
      const on = throughDish(
        d.index,
        d.radius,
        d.from as unknown as Spot,
        d.along as unknown as Spot,
      )!;
      expect(Math.hypot(...on.at)).toBeCloseTo(d.radius, 9);
      expect(on.along[0]).toBeCloseTo(d.out[0]!, 9);
      expect(on.along[1]).toBeCloseTo(d.out[1]!, 9);
    }
    expect(throughDish(1.333, 112, [100, 0], [0, -1])).toBeUndefined();
  });
});

describe("a mark behind the glass", () => {
  test("looks real ÷ n deep straight on, and nearer still from the side", () => {
    expect(apparentDepth(1.5, 60, 0)).toBe(40);
    expect(apparentDepth(1.5, 60, 0.01)).toBeCloseTo(40, 5);
    let last = Infinity;
    for (let angle = 0; angle <= 85; angle += 5) {
      const now = apparentDepth(1.5, 60, angle);
      expect(now).toBeLessThan(last);
      last = now;
    }
    expect(() => apparentDepth(1.5, 0, 10)).toThrow(RangeError);
  });
});

describe("a prism", () => {
  test("turns a ray as the least-time paths say", () => {
    for (const p of fixture.prism)
      expect(rel(prismDeviation(p.index, 60, p.angle)!, p.deviation)).toBeLessThan(1e-5);
  });

  test("turns it least along the symmetrical path", () => {
    const { angle, deviation } = leastDeviation(1.52, 60);
    expect(prismDeviation(1.52, 60, angle)).toBeCloseTo(deviation, 10);
    for (const by of [-5, -0.5, 0.5, 5])
      expect(prismDeviation(1.52, 60, angle + by)!).toBeGreaterThan(deviation);
  });
});

describe("a ray traced through a shape", () => {
  const block: Outline = {
    corners: [
      [-55, -32],
      [55, -32],
      [55, 32],
      [-55, 32],
    ],
  };
  const into = (shape: Outline, at: Spot, normal: Spot, along: Spot, n: number) =>
    traceThrough(
      shape,
      { at, normal, along, from: [at[0] - 100 * along[0], at[1] - 100 * along[1]] },
      n,
      1e-4,
    );
  const leaving = (beams: readonly Beam[]) => beams.filter((b) => !b.inside && b.to === undefined);

  test("a block sends it on the same way, moved sideways by the formula", () => {
    const along = turn(50);
    const beams = into(block, [-25, 32], [0, 1], along, 1.52);
    const out = leaving(beams).find((b) => b.turns === 0)!;
    expect(out.along[0]).toBeCloseTo(along[0], 12);
    expect(out.along[1]).toBeCloseTo(along[1], 12);
    const [dx, dy] = [out.from[0] + 25, out.from[1] - 32];
    expect(Math.abs(dx * along[1] - dy * along[0])).toBeCloseTo(blockShift(1.52, 64, 50), 10);
  });

  test("a prism turns it by the formula", () => {
    const h = 50 * Math.sqrt(3);
    const prism: Outline = {
      corners: [
        [-50, -h / 3],
        [50, -h / 3],
        [0, (2 * h) / 3],
      ],
    };
    const way = ((-30 + 49) * Math.PI) / 180;
    const along: Spot = [Math.cos(way), Math.sin(way)];
    const beams = into(prism, [-25, h / 6], [-Math.sqrt(3) / 2, 0.5], along, 1.52);
    const out = leaving(beams).find((b) => b.turns === 0)!;
    const turned = ((way - Math.atan2(out.along[1], out.along[0])) * 180) / Math.PI;
    expect(turned).toBeCloseTo(prismDeviation(1.52, 60, 49)!, 9);
  });

  test("half a round lets it in unbent, and traps it past the critical angle", () => {
    const half: Outline = { radius: 50 };
    const go = (deg: number) => {
      const along = turn(deg);
      return into(half, [-50 * along[0], -50 * along[1]], [-along[0], -along[1]], along, 1.5);
    };
    const below = (beams: readonly Beam[]) => leaving(beams).filter((b) => b.along[1] < -1e-9);
    expect(below(go(40)).length).toBeGreaterThan(0);
    expect(below(go(43))).toHaveLength(0);
  });

  test("no light is lost: what leaves, with the faint rest, is all that came", () => {
    for (const deg of [0, 30, 60, 85]) {
      const total = leaving(into(block, [-25, 32], [0, 1], turn(deg), 1.52)).reduce(
        (sum, b) => sum + b.power,
        0,
      );
      expect(total).toBeGreaterThan(0.99);
      expect(total).toBeLessThanOrEqual(1 + 1e-12);
    }
  });
});
