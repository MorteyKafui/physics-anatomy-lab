import { describe, expect, test } from "bun:test";

import { forkPartials, HIGHEST_PARTIAL, pluckPartials } from "../src";

describe("simulation sounds", () => {
  test("a fork sounds its note for τ, with a short clang above it", () => {
    const [note, clang] = forkPartials(256, 4);
    expect(note).toEqual({ frequency: 256, gain: 0.5, decay: 4 });
    expect(clang?.frequency).toBeCloseTo(256 * 6.267, 6);
    expect(clang?.decay).toBeLessThan(0.2);
    expect(forkPartials(2000, 4)).toHaveLength(1);
    expect(forkPartials(0, 4)).toEqual([]);
  });

  test("a wire plucked in the middle has only odd harmonics, falling as 1/n²", () => {
    const partials = pluckPartials(200, 170);
    expect(partials.map((p) => p.frequency / 200)).toEqual([1, 3, 5, 7, 9, 11]);
    expect(partials[1]!.gain / partials[0]!.gain).toBeCloseTo(1 / 9, 12);
  });

  test("each harmonic rings for Q / πfₙ, as the model's modes do", () => {
    for (const p of pluckPartials(256, 170, 0.2))
      expect(p.decay).toBeCloseTo(170 / (Math.PI * p.frequency), 12);
  });

  test("nothing above the highest partial, and bad input plays nothing", () => {
    expect(pluckPartials(5000, 170).every((p) => p.frequency < HIGHEST_PARTIAL)).toBe(true);
    expect(pluckPartials(200, 170, 1)).toEqual([]);
    expect(pluckPartials(-1, 170)).toEqual([]);
  });
});
