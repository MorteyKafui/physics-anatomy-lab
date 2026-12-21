import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/model-limits.json";
import {
  airDensityAt,
  airViscosity,
  crossModeFrequency,
  dampedFactor,
  FIRST_CROSS_MODE,
  helmholtz,
  resonanceLength,
  resonanceLengthWithWall,
  sonometerWireById,
  speedOfSound,
  STEEL_YOUNG_MODULUS,
  stiffnessFactor,
  stiffnessNumber,
  stretchFactor,
  stretchTension,
  wallSlowing,
} from "../src";

const wire = sonometerWireById("steel-30")!;
const T = 24.394041875;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

describe("analytic results", () => {
  test("a vanishing swing leaves the note alone; a small one raises it by 3κa²/8", () => {
    expect(stretchFactor(wire, T, 0.39, 0)).toBe(1);
    const area = (Math.PI * wire.diameter ** 2) / 4;
    const kappa = (STEEL_YOUNG_MODULUS * area * (Math.PI / 0.39) ** 2) / (4 * T);
    const a = 1e-4;
    expect(rel(stretchFactor(wire, T, 0.39, a)! - 1, (3 * kappa * a * a) / 8)).toBeLessThan(1e-3);
    expect(stretchTension(wire, 0.39, a)! / T).toBeCloseTo(kappa * a * a, 12);
  });

  test("a stiff pinned wire is √(1 + Bn²) higher", () => {
    const b = stiffnessNumber(wire, T, 0.39)!;
    expect(b).toBeCloseTo(
      (Math.PI ** 3 * STEEL_YOUNG_MODULUS * wire.diameter ** 4) / (64 * T * 0.39 ** 2),
      15,
    );
    expect(stiffnessFactor(wire, T, 0.39, 3)).toBeCloseTo(Math.sqrt(1 + 9 * b), 15);
  });

  test("damping lowers a note by √(1 − 1/4Q²)", () => {
    expect(dampedFactor(0.5)).toBeUndefined();
    expect(dampedFactor(1)).toBeCloseTo(Math.sqrt(3) / 2, 15);
  });

  test("the wall's drag halves as the tube's radius doubles, and moves L by δ(2n − 1)λ/4", () => {
    const tube = { length: 1, radius: 0.01, temperatureC: 28 };
    const d = wallSlowing(tube, 512)!;
    expect(wallSlowing({ ...tube, radius: 0.02 }, 512)! * 2).toBeCloseTo(d, 15);
    const lambda = speedOfSound(28)! / 512;
    const shift = resonanceLength(tube, 512, 2)! - resonanceLengthWithWall(tube, 512, 2)!;
    expect(shift).toBeCloseTo((3 * lambda * d) / 4, 12);
  });

  test("sound can cross the tube above 1.8412 v / 2πr", () => {
    const tube = { length: 1, radius: 0.02, temperatureC: 20 };
    expect(crossModeFrequency(tube)! * 2 * Math.PI * 0.02).toBeCloseTo(
      FIRST_CROSS_MODE * speedOfSound(20)!,
      9,
    );
  });

  test("the neck as a pipe satisfies k L′ tan(k L′) = A L′ / V and lies below the formula", () => {
    const flask = helmholtz.ROUND_BOTTOM_FLASK;
    const state = { waterVolume: 150e-6, temperatureC: 28 };
    const f = helmholtz.resonantFrequencyNeckPipe(flask, state)!;
    const length = helmholtz.effectiveNeckLength(flask)!;
    const x = (2 * Math.PI * f * length) / helmholtz.speedOfSound(28)!;
    const q = (helmholtz.neckArea(flask)! * length) / helmholtz.airVolume(flask, 150e-6)!;
    expect(x * Math.tan(x)).toBeCloseTo(q, 12);
    expect(f).toBeLessThan(helmholtz.resonantFrequency(flask, state)!);
  });

  test("impossible inputs give no result", () => {
    expect(stretchFactor(wire, T, 0.39, -1)).toBeUndefined();
    expect(stiffnessFactor(wire, 0, 0.39)).toBeUndefined();
    expect(airViscosity(-300)).toBeUndefined();
    expect(airDensityAt(20, 0)).toBeUndefined();
    expect(
      helmholtz.resonantFrequencyNeckPipe(helmholtz.ROUND_BOTTOM_FLASK, {
        waterVolume: 1,
        temperatureC: 20,
      }),
    ).toBeNull();
  });
});

describe("against the independent Python models", () => {
  test("the stretching wire: the Duffing ODE", () => {
    for (const c of fixture.stretch)
      expect(
        rel(
          stretchFactor(sonometerWireById(c.wire)!, c.tension, c.length, c.amplitude, c.n)!,
          c.factor,
        ),
      ).toBeLessThan(1e-9);
  });

  test("the stiff wire: finite-difference eigenvalues", () => {
    for (const c of fixture.stiffness)
      expect(
        rel(stiffnessFactor(sonometerWireById(c.wire)!, c.tension, c.length, c.n)!, c.factor),
      ).toBeLessThan(1e-5);
  });

  test("the tube's wall: the Bessel-function tube model, to the wide-tube limit's 3 %", () => {
    for (const c of fixture.wall)
      expect(
        rel(
          wallSlowing({ length: 1, radius: c.radius, temperatureC: c.temperatureC }, c.frequency)!,
          c.slowing,
        ),
      ).toBeLessThan(0.03);
  });

  test("the flask's neck: a chain of air slugs", () => {
    for (const c of fixture.neck)
      expect(
        rel(
          helmholtz.resonantFrequencyNeckPipe(
            { bulbVolume: c.bulbVolume, neckRadius: c.neckRadius, neckLength: c.neckLength, q: 18 },
            { waterVolume: c.water, temperatureC: c.temperatureC },
          )!,
          c.frequency,
        ),
      ).toBeLessThan(1e-6);
  });
});
