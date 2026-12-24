import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/slits-bench.json";
import {
  AIR_INDEX,
  brightFringe,
  brightnessAt,
  fringeSpacing,
  gratingBrightness,
  highestOrder,
  lightFrequency,
  pathDifference,
} from "../src";

const NM = 1e-9;
const MM = 1e-3;

describe("slits on an optical bench", () => {
  test("the bright fringes are where the independent model finds them", () => {
    expect(fixture.fringes.length).toBe(288);
    for (const f of fixture.fringes) {
      const y = brightFringe(f.order, f.wavelength, f.distance, f.spacing, f.index);
      if (f.y === null) expect(y).toBeUndefined();
      // The far field against real distances: apart by about (d / D)², far under a micrometre.
      else expect(Math.abs(y! / f.y - 1)).toBeLessThan(1e-6);
    }
  });

  test("so are the brightness and the path difference, all across the screen", () => {
    for (const s of fixture.screens)
      for (const p of s.points) {
        expect(Math.abs(brightnessAt(s, p.y, s.distance) - p.brightness)).toBeLessThan(1e-9);
        expect(Math.abs(pathDifference(p.y, s.distance, s.spacing) - p.path)).toBeLessThan(
          s.wavelength * 1e-4,
        );
      }
  });

  test("a grating's spots are where, and as bright as, thousands of added waves make them", () => {
    expect(fixture.gratings.length).toBe(5);
    for (const g of fixture.gratings)
      for (const [i, y] of g.places.entries())
        expect(
          Math.abs(gratingBrightness(g, y) - g.brightness[i]!),
          `${g.spacing} ${g.wavelength} at ${y}`,
        ).toBeLessThan(0.01);
  });

  test("a grating has only so many orders", () => {
    expect(highestOrder(650 * NM, MM / 300)).toBe(5);
    expect(highestOrder(650 * NM, MM / 600)).toBe(2);
    expect(highestOrder(500 * NM, 1000 * NM)).toBe(1);
    const g = {
      spacing: MM / 600,
      gap: MM / 1800,
      wavelength: 532 * NM,
      distance: 0.4,
      beam: 1.5 * MM,
    };
    expect(gratingBrightness(g, 0)).toBeCloseTo(1, 9);
    expect(() => gratingBrightness({ ...g, gap: g.spacing }, 0)).toThrow(RangeError);
  });

  test("near the middle the school formula and the exact place agree", () => {
    const [lam, dist, d] = [650 * NM, 0.7, 0.2 * MM];
    expect(fringeSpacing(lam, dist, d) / MM).toBeCloseTo(2.275, 10);
    expect(brightFringe(1, lam, dist, d)! / fringeSpacing(lam, dist, d)).toBeCloseTo(1, 4);
  });

  test("at every bright fringe the paths differ by whole wavelengths, in any medium", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 4 }),
        fc.double({ min: 400, max: 700, noNaN: true }),
        fc.double({ min: 0.3, max: 2, noNaN: true }),
        fc.double({ min: 0.003, max: 0.5, noNaN: true }),
        fc.constantFrom(1, AIR_INDEX, 1.33),
        (m, nm, dist, mm, index) => {
          const y = brightFringe(m, nm * NM, dist, mm * MM, index)!;
          const waves = (pathDifference(y, dist, mm * MM) * index) / (nm * NM);
          expect(waves).toBeCloseTo(m, 9);
        },
      ),
    );
  });

  test("red light at 650 nm waves 4.61 × 10¹⁴ times a second", () => {
    expect(lightFrequency(650 * NM) / 1e14).toBeCloseTo(4.612, 3);
  });

  test("a size that is not a length is refused", () => {
    expect(() => fringeSpacing(0, 1, 1)).toThrow(RangeError);
    expect(() => brightFringe(1, 650 * NM, Number.NaN, MM)).toThrow(RangeError);
    expect(brightFringe(3, 650 * NM, 0.7, MM / 600)).toBeUndefined();
  });
});
