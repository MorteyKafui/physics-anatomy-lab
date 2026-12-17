import { describe, expect, test } from "bun:test";
import { helmholtz } from "@pa/physics";

import {
  f0Of,
  INITIAL,
  noteCurve,
  onDial,
  readingsOf,
  WATER,
} from "../src/app/simulations/helmholtz-resonator/model";

// The singing flask's readings are the Helmholtz model's (AGENTS.md rule 1).
const FLASK = helmholtz.ROUND_BOTTOM_FLASK;
const f0 = (water: number, temperatureC = 28) =>
  helmholtz.resonantFrequency(FLASK, { waterVolume: water * 1e-6, temperatureC })!;

describe("the singing flask's model", () => {
  test("opens with 150 cm³ of water, the generator a little below the flask's note", () => {
    expect(INITIAL.water).toBe(150);
    expect(INITIAL.temperature).toBe(28);
    expect(INITIAL.frequency).toBe(onDial(f0(150) * 0.92));
    const r = readingsOf(INITIAL);
    expect(r.f0).toBe(f0(150));
    expect(r.side).toBe(-1);
  });

  test("on the flask's note it sings; above it, it does not", () => {
    expect(readingsOf({ ...INITIAL, frequency: onDial(f0Of(INITIAL)) }).side).toBe(0);
    expect(readingsOf({ ...INITIAL, frequency: 300 }).side).toBe(1);
  });

  test("a quarter of the air doubles the note: 150 cm³ to 450 cm³ of water", () => {
    expect(f0(450) / f0(150)).toBeCloseTo(2, 6);
    expect(readingsOf({ ...INITIAL, water: 450 }).air * 1e6).toBeCloseTo(100, 6);
  });

  test("the curve is f₀ against the air left, over every pour the flask takes", () => {
    const curve = noteCurve(INITIAL);
    expect(curve.length).toBe(WATER.max / 5 + 1);
    for (const [v, f] of curve) expect(f).toBeCloseTo(f0(FLASK.bulbVolume * 1e6 - v), 6);
    // Less air, a higher note.
    expect(curve[0]![1]).toBeGreaterThan(curve.at(-1)![1]);
  });

  test("warmer air raises the note", () => {
    expect(readingsOf({ ...INITIAL, temperature: 38 }).f0).toBeGreaterThan(readingsOf(INITIAL).f0);
  });
});
