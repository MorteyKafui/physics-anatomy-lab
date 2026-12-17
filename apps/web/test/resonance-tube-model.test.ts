import { describe, expect, test } from "bun:test";
import { endCorrection, fromTwoResonances, resonanceLength, speedOfSound } from "@pa/physics";

import {
  AIR,
  INITIAL,
  loudnessCurve,
  peaksOf,
  readingsOf,
  speedFromTwo,
} from "../src/app/simulations/resonance-tube/model";

// The resonance tube's readings are the model's (AGENTS.md rule 1): the figure's tube is 1 m long
// with a 2.0 cm inside radius.
const tube = (temperatureC: number) => ({ length: 1, radius: 0.02, temperatureC });

describe("the resonance tube's model", () => {
  test("opens at the 512 Hz fork's first resonance at 28 °C", () => {
    const r = readingsOf(INITIAL);
    expect(r.resonance).toBe(1);
    expect(r.speed).toBe(speedOfSound(28)!);
    expect(r.e).toBe(endCorrection(tube(28))!);
    expect(r.l1).toBe(resonanceLength(tube(28), 512, 1)!);
    expect(r.loudness).toBeGreaterThan(0.99);
  });

  test("between resonances the tube is not resonating", () => {
    expect(readingsOf({ ...INITIAL, airColumn: 30 }).resonance).toBe(0);
  });

  test("the second resonance is told apart from the first", () => {
    const l2 = resonanceLength(tube(28), 512, 2)! * 100;
    expect(readingsOf({ ...INITIAL, airColumn: Math.round(l2 * 10) / 10 }).resonance).toBe(2);
  });

  test("the curve peaks at every resonance in the tube's reach, and nowhere else above −3 dB", () => {
    const peaks = peaksOf(INITIAL);
    expect(peaks.length).toBe(3);
    const curve = loudnessCurve(INITIAL);
    for (const p of peaks) expect(curve.find(([x]) => x === p)?.[1]).toBeGreaterThan(0.999);
    for (const [x, y] of curve)
      // With Q = 30 a peak is about (L + e)/30 wide each side, so the long column's are wider.
      if (y > Math.SQRT1_2) expect(peaks.some((p) => Math.abs(p - x) < (p + 1.2) / 30)).toBe(true);
    expect(curve[0]![0]).toBe(AIR.min);
    expect(curve.at(-1)![0]).toBe(AIR.max);
  });

  test("v from two resonances needs no end correction", () => {
    const a = resonanceLength(tube(28), 512, 1)!;
    const b = resonanceLength(tube(28), 512, 2)!;
    expect(speedFromTwo(INITIAL)).toBe(fromTwoResonances(512, a, b)!.speed);
    expect(speedFromTwo(INITIAL)!).toBeCloseTo(speedOfSound(28)!, 6);
  });

  test("warmer air moves the first resonance down the tube", () => {
    expect(readingsOf({ ...INITIAL, temperature: 38 }).l1!).toBeGreaterThan(
      readingsOf(INITIAL).l1!,
    );
  });
});
