import { describe, expect, test } from "bun:test";
import { endCorrection, resonanceLength, speedOfSound } from "@pa/physics";

import {
  AIR,
  BENCH,
  BOOMING,
  FORK,
  FORKS,
  gapOf,
  INITIAL,
  loudnessCurve,
  peaksOf,
  readingsOf,
  RULED,
  speedFromGap,
} from "../src/app/simulations/resonance-tube/model";

// The resonance tube's readings are the model's (AGENTS.md rule 1): the figure's tube is 1 m long
// with a 2.0 cm inside radius.
const tube = (temperatureC: number) => ({ length: 1, radius: 0.02, temperatureC });

describe("the resonance tube's model", () => {
  test("opens short of the 512 Hz fork's first resonance, every reading from the model", () => {
    const r = readingsOf(INITIAL);
    expect(r.resonance).toBe(0);
    expect(r.loudness).toBeLessThan(0.3);
    expect(INITIAL.airColumn / 100).toBeLessThan(r.l1!);
    expect(r.speed).toBe(speedOfSound(28)!);
    expect(r.e).toBe(endCorrection(tube(28))!);
    expect(r.l1).toBe(resonanceLength(tube(28), 512, 1)!);
  });

  test("the first and second booms can be landed on with the 0.1 cm buttons, for every fork", () => {
    for (const fork of FORKS)
      for (const l of [readingsOf({ ...INITIAL, fork }).l1, readingsOf({ ...INITIAL, fork }).l2]) {
        if (l === undefined) continue;
        const airColumn = Math.round(l * 1000) / 10;
        expect(readingsOf({ ...INITIAL, fork, airColumn }).loudness).toBeGreaterThan(BOOMING);
      }
    // Typed by hand, a fork's note may be any the control allows.
    for (const f of FORKS) expect(f >= FORK.min && f <= FORK.max).toBe(true);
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

  test("the ruler laid between two booms gives the speed of sound, with no end correction", () => {
    const { l1, l2, lambda } = readingsOf(INITIAL);
    const laid = { ...BENCH, ends: [l1!, l2!] as const };
    expect(gapOf(laid)).toBeCloseTo(lambda / 2, 12);
    expect(speedFromGap(laid)!).toBeCloseTo(speedOfSound(28)!, 6);
    // Either end may be the upper one.
    expect(speedFromGap({ ...BENCH, ends: [l2!, l1!] })!).toBeCloseTo(speedOfSound(28)!, 6);
    // It opens away from the answer, and a reading good enough to count is within 4% of it.
    expect(Math.abs(gapOf(BENCH) - lambda / 2)).toBeGreaterThan(RULED);
    expect((RULED * 2) / lambda).toBeLessThan(0.04);
  });

  test("warmer air moves the first resonance down the tube", () => {
    expect(readingsOf({ ...INITIAL, temperature: 38 }).l1!).toBeGreaterThan(
      readingsOf(INITIAL).l1!,
    );
  });
});
