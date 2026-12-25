import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/decay.json";
import { binomial, chanceFrom, decayRun, shareLeft, shownRate, windowShare } from "../src";

const QUIET = { halfLife: 70, caught: 0.1, background: 0, dead: 0 };
const stats = (values: readonly number[]) => {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1));
  return { mean, sd };
};

describe("nuclei that decay by chance", () => {
  test("many runs have the exact distribution's mean and spread", () => {
    const runs = 600;
    for (const c of fixture.left) {
      const step = 1.75;
      const at = Math.round(c.t / step);
      const all = Array.from(
        { length: runs },
        (_, seed) => decayRun({ ...QUIET, nuclei: c.nuclei, seed }, step, at).left[at]!,
      );
      const { mean, sd } = stats(all);
      const name = `${c.nuclei} nuclei, ${c.t} s`;
      // Within four times what a mean and a spread of so many runs wander by themselves.
      expect(Math.abs(mean - c.mean), name).toBeLessThan((4 * c.sd) / Math.sqrt(runs));
      expect(Math.abs(sd / c.sd - 1), name).toBeLessThan(4 / Math.sqrt(2 * runs));
    }
  });

  test("the same seed gives the same run, and another gives another", () => {
    const run = (seed: number) => [...decayRun({ ...QUIET, nuclei: 1000, seed }, 1, 100).left];
    expect(run(3)).toEqual(run(3));
    expect(run(3)).not.toEqual(run(4));
  });

  test("nuclei are only ever lost, and no more are counted than have decayed", () => {
    const r = decayRun({ ...QUIET, nuclei: 5000, seed: 9 }, 1, 400);
    for (let i = 0; i < 400; i += 1) {
      expect(r.left[i + 1]!).toBeLessThanOrEqual(r.left[i]!);
      expect(r.counted[i + 1]!).toBeGreaterThanOrEqual(r.counted[i]!);
    }
    expect(r.counted[400]!).toBeLessThanOrEqual(5000 - r.left[400]!);
    expect(shareLeft(70, 140)).toBeCloseTo(0.25, 12);
  });

  test("chance is even, for few and for many", () => {
    const next = chanceFrom(1);
    for (const [n, p] of [
      [10, 0.3],
      [1e6, 5e-6],
      [400, 0.8],
      [1e5, 0.2],
    ] as const) {
      const { mean, sd } = stats(Array.from({ length: 4000 }, () => binomial(n, p, next)));
      const want = Math.sqrt(n * p * (1 - p));
      expect(Math.abs(mean - n * p)).toBeLessThan((4 * want) / Math.sqrt(4000));
      expect(Math.abs(sd / want - 1)).toBeLessThan(0.06);
    }
  });
});

describe("the tube", () => {
  test("misses what arrives while it is blind, as arrivals timed one by one do", () => {
    for (const c of fixture.shown)
      expect(Math.abs(shownRate(c.arriving, c.dead) / c.shown - 1)).toBeLessThan(0.01);
  });

  test("and a whole run does as well", () => {
    // Long-lived, so its rate hardly changes: 1000 a second arriving.
    const r = decayRun(
      { nuclei: 1e9, halfLife: Math.LN2 * 1e5, caught: 0.1, background: 0, dead: 2e-4, seed: 2 },
      1,
      400,
    );
    expect(r.counted[400]! / 400 / shownRate(1000, 2e-4)).toBeCloseTo(1, 2);
  });

  test("fills a share of the sphere that falls as the distance squared", () => {
    for (const w of fixture.window)
      expect(windowShare(w.radius, w.distance)).toBeCloseTo(w.share, 9);
    expect(windowShare(0.01, 0.1) / windowShare(0.01, 0.2)).toBeCloseTo(4, 1);
  });
});
