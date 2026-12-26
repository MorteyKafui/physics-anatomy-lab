import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/light-from-hydrogen/happens";
import {
  ANGLE,
  angleOf,
  brightAt,
  colourName,
  corners,
  energyOf,
  HIGHEST,
  INITIAL,
  jumpFrom,
  jumpTo,
  kindOf,
  levelOf,
  lineOf,
  measured,
  onWire,
  raysOf,
  shortestOf,
  TO,
  wavelengthOf,
} from "../src/app/simulations/light-from-hydrogen/model";
import { HYDROGEN_PUZZLES } from "../src/app/simulations/light-from-hydrogen/puzzles";
import { LIGHT_FROM_HYDROGEN } from "../src/app/simulations/light-from-hydrogen/sim";
import { HYDROGEN_WALK } from "../src/app/simulations/light-from-hydrogen/walk";

const jumps = Array.from({ length: TO.max }, (_, i) => i + 1).flatMap((to) =>
  Array.from({ length: HIGHEST - to }, (_, i) => ({ ...INITIAL, to, from: to + 1 + i })),
);

describe("the light", () => {
  test("only the jumps down to level 2 can be seen, and they have the colours they should", () => {
    for (const s of jumps)
      expect(kindOf(wavelengthOf(s)), `${s.from} to ${s.to}`).toBe(
        s.to === 1 ? "ultraviolet" : s.to === 2 ? "seen" : "infrared",
      );
    expect([3, 4, 5, 6, 7].map((n) => colourName(lineOf(INITIAL, n, 2)))).toEqual([
      "red",
      "green",
      "violet",
      "violet",
      "violet",
    ]);
  });

  test("the photon takes what the electron loses, and no jump passes the shortest wave", () => {
    for (const s of jumps) {
      expect(energyOf(s)).toBeCloseTo(levelOf(s, s.from) - levelOf(s, s.to), 6);
      expect(wavelengthOf(s)).toBeGreaterThan(shortestOf(s));
    }
  });

  test("the telescope measures the wavelength that is there, on either grating", () => {
    for (const lines of [300, 600])
      for (const r of raysOf({ ...INITIAL, lines })) {
        const s = { ...INITIAL, lines, angle: r.angle };
        expect(onWire(s)?.id).toBe(r.id);
        expect(measured(s) / r.order).toBeCloseTo(r.wavelength, 6);
      }
    expect(angleOf(1e5, 600)).toBeNaN();
  });

  test("it is dark between the lines and bright on them", () => {
    expect(brightAt(INITIAL, 10)).toBe(0);
    expect(brightAt(INITIAL, raysOf(INITIAL)[0]!.angle)).toBeCloseTo(100, 6);
    const at = corners(INITIAL);
    expect(at[0]).toBe(ANGLE.min);
    expect(at.at(-1)).toBe(ANGLE.max);
  });
});

test("a jump is always down, whichever end is moved", () => {
  expect(jumpFrom({ ...INITIAL, from: 6, to: 4 }, 2)).toMatchObject({ from: 2, to: 1 });
  expect(jumpTo({ ...INITIAL, from: 3, to: 1 }, 5)).toMatchObject({ from: 6, to: 5 });
  for (const s of jumps) expect(s.from).toBeGreaterThan(s.to);
});

test("the button goes to each line in turn, then back to straight on", () => {
  const next = LIGHT_FROM_HYDROGEN.actions.find((a) => a.id === "next")!.set!;
  let s = { ...INITIAL, angle: 0 };
  const seen: string[] = [];
  for (let i = 0; i < 40; i++) {
    s = next(s);
    if (s.angle === 0) break;
    const r = onWire(s);
    expect(r, `${s.angle}`).toBeDefined();
    seen.push(r!.id);
  }
  expect(s.angle).toBe(0);
  expect(new Set(seen)).toEqual(
    new Set(
      raysOf(INITIAL)
        .filter((r) => r.angle < ANGLE.max)
        .map((r) => r.id),
    ),
  );
});

test("what is said about every jump has its numbers", () => {
  for (const heavy of [false, true])
    for (const s of jumps) {
      const h = happensOf({ ...s, heavy });
      expect(JSON.stringify(h)).not.toMatch(/undefined|Infinity/);
      expect(h.formulas).toHaveLength(3);
    }
  expect(happensOf({ ...INITIAL, from: 3, to: 2 }).formulas[1]!.worked).toContain("656.47 nm");
});

test("the hints of the puzzle find every grating it hides", () => {
  const p = HYDROGEN_PUZZLES.find((x) => x.id === "grating")!;
  if (p.kind !== "hidden") throw new Error("not hidden");
  for (const lines of p.secrets) {
    const red = raysOf({ ...INITIAL, lines }).find((r) => r.from === 3 && r.order === 1)!;
    // Read as near as the telescope can be set.
    const read = Math.round(red.angle / ANGLE.step) * ANGLE.step;
    const n = (1e6 * Math.sin((read * Math.PI) / 180)) / 656.47;
    expect(Math.abs(n - lines)).toBeLessThan(p.within / 2);
  }
});

test("the walk: a lighter nucleus makes the red line longer", () => {
  const at = (m: number) => HYDROGEN_WALK.at(INITIAL, m);
  const off = (m: number) => at(m).full - at(m).formula;
  expect(off(8000)).toBeLessThan(0.1);
  expect(off(1836)).toBeGreaterThan(0.3);
  expect(off(1836) - off(3670)).toBeCloseTo(0.179, 2);
});
