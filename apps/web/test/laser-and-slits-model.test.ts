import { describe, expect, test } from "bun:test";
import { colourOf } from "@pa/apparatus/laser-and-slits";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  brightnessCurve,
  DISTANCE,
  INITIAL,
  isBright,
  isDark,
  PROBE,
  readingsOf,
  SPACING,
  WAVELENGTH,
} from "../src/app/simulations/laser-and-slits/model";
import { SLITS_WALK } from "../src/app/simulations/laser-and-slits/walk";

describe("the laser and slits' numbers", () => {
  test("red light, slits 0.20 mm apart, 60 cm away: stripes 1.95 mm apart", () => {
    expect(readingsOf(INITIAL).fringe).toBeCloseTo(1.95, 10);
    expect(readingsOf({ ...INITIAL, distance: 80 }).fringe).toBeCloseTo(2.6, 10);
  });

  test("dark where the paths differ by half a wavelength, bright at a whole one", () => {
    const dark = { ...INITIAL, probe: 1 };
    expect(readingsOf(dark).waves).toBeCloseTo(0.513, 3);
    expect(isDark(dark)).toBe(true);
    expect(isBright(dark)).toBe(false);
    const bright = { ...INITIAL, probe: 2 };
    expect(isBright(bright)).toBe(true);
    expect(isDark(bright)).toBe(false);
    // The bright middle is not something found: it is where the meter starts.
    expect(isBright(INITIAL)).toBe(false);
  });

  test("one slit, or no laser, has no dark or bright stripe to find", () => {
    for (let probe = PROBE.min; probe <= PROBE.max; probe += 0.5) {
      expect(isDark({ ...INITIAL, probe, count: 1 })).toBe(false);
      expect(isBright({ ...INITIAL, probe, count: 1 })).toBe(false);
      expect(readingsOf({ ...INITIAL, probe, on: false }).level).toBe(0);
    }
    expect(readingsOf({ ...INITIAL, count: 1 }).fringe).toBeUndefined();
  });

  test("the first dark stripe can be reached with the meter's own steps, whatever the set-up", () => {
    for (const wavelength of [WAVELENGTH.min, 532, WAVELENGTH.max])
      for (const spacing of [SPACING.min, 0.2, SPACING.max])
        for (const distance of [DISTANCE.min, 60, DISTANCE.max]) {
          const s = { ...INITIAL, wavelength, spacing, distance };
          const half = readingsOf(s).fringe! / 2;
          const near = [0, 1, 2].flatMap((n) => {
            const at = Math.floor(((2 * n + 1) * half) / PROBE.step) * PROBE.step;
            return [at, at + PROBE.step];
          });
          expect(
            near.some((probe) => isDark({ ...s, probe })),
            JSON.stringify(s),
          ).toBe(true);
        }
  });

  test("the graph is the same from side to side, and never brighter than the middle", () => {
    const curve = brightnessCurve(INITIAL);
    expect(curve[0]![0]).toBe(PROBE.min);
    expect(curve.at(-1)![0]).toBe(PROBE.max);
    for (const [i, [, v]] of curve.entries()) {
      expect(v).toBeLessThanOrEqual(1);
      expect(v).toBeCloseTo(curve[curve.length - 1 - i]![1], 10);
    }
  });

  test("the formula breaks for a fine grating, never for the slits on the bench", () => {
    const edge = survey(SLITS_WALK, INITIAL).stretches[0]!;
    expect(edge.holds).toBe(true);
    expect(edge.to).toBeGreaterThan(200);
    expect(edge.to).toBeLessThan(260);
    const fine = judge(SLITS_WALK, INITIAL, 600);
    expect(fine.formula).toBeCloseTo(234, 6);
    expect(fine.full).toBeCloseTo(254, 0);
    expect(fine.matters.map((e) => e.id)).toEqual(["angle"]);
    expect(fine.safe.map((e) => e.id)).toEqual(["air"]);
  });

  test("each laser is drawn in its own colour", () => {
    const strongest = (nm: number) => {
      const c = colourOf(nm * 1e-9);
      return c.indexOf(Math.max(...c));
    };
    expect([650, 532, 450].map(strongest)).toEqual([0, 1, 2]);
    const [r, , b] = colourOf(405e-9);
    expect(b).toBe(1);
    expect(r).toBeGreaterThan(0.1);
  });
});
