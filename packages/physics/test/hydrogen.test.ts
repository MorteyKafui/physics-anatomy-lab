import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/hydrogen.json";
import {
  DEUTERON,
  gratingAngle,
  HC,
  hydrogenLevel,
  hydrogenLine,
  PROTON,
  RYDBERG,
  RYDBERG_EV,
} from "../src";

describe("hydrogen", () => {
  test("has the levels that the Schrödinger equation gives on a grid", () => {
    for (const l of fixture.levels)
      expect(
        Math.abs(hydrogenLevel(l.n, l.nucleus) / l.energy - 1),
        JSON.stringify(l),
      ).toBeLessThan(1e-6);
  });

  test("and the lines", () => {
    for (const l of fixture.lines)
      expect(
        Math.abs(hydrogenLine(l.from, l.to, l.nucleus) / l.wavelength - 1),
        JSON.stringify(l),
      ).toBeLessThan(2e-6);
  });

  test("a photon has just the energy the electron loses", () => {
    for (const [from, to] of [
      [2, 1],
      [3, 2],
      [6, 2],
      [7, 4],
    ] as const) {
      const lost = hydrogenLevel(from) - hydrogenLevel(to);
      expect(HC / (hydrogenLine(from, to) * 1e9) / lost).toBeCloseTo(1, 8);
    }
    expect((RYDBERG * HC) / 1e9 / RYDBERG_EV).toBeCloseTo(1, 8);
  });

  test("its four lines to be seen are where they are measured, in a vacuum", () => {
    const seen = [3, 4, 5, 6].map((n) => hydrogenLine(n, 2) * 1e9);
    for (const [i, nm] of [656.46, 486.27, 434.17, 410.29].entries())
      expect(Math.abs(seen[i]! - nm)).toBeLessThan(0.03);
  });

  test("heavy hydrogen's lines are a little shorter", () => {
    const shift = hydrogenLine(3, 2, PROTON) - hydrogenLine(3, 2, DEUTERON);
    expect(shift * 1e9).toBeCloseTo(0.179, 2);
  });
});

test("a grating sends a longer wave further round, and none past a right angle", () => {
  const degrees = (nm: number, order = 1) =>
    (gratingAngle(nm * 1e-9, 600e3, order) * 180) / Math.PI;
  expect(degrees(656.47)).toBeCloseTo(23.2, 1);
  expect(degrees(486.27)).toBeLessThan(degrees(656.47));
  expect(degrees(656.47, 3)).toBeNaN();
});
