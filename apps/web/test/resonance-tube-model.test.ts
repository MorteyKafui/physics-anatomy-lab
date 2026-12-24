import { describe, expect, test } from "bun:test";
import { endCorrection, resonanceLength, speedOfSound } from "@pa/physics";

import { happensOf, TUBE_CASES } from "../src/app/simulations/resonance-tube/cases";
import {
  AIR,
  at,
  BENCH,
  BOOMING,
  fitted,
  FORK,
  FORKS,
  gapOf,
  INITIAL,
  loudnessCurve,
  peaksOf,
  reachIn,
  readingsOf,
  resonancesOf,
  RULED,
  speedFromGap,
  type TubeState,
} from "../src/app/simulations/resonance-tube/model";
import { TUBE_PUZZLES } from "../src/app/simulations/resonance-tube/puzzles";
import { RESONANCE_TUBE } from "../src/app/simulations/resonance-tube/sim";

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

  test("open at the bottom it booms at about twice the length, within what the glass can slide to", () => {
    const open = fitted({ ...INITIAL, open: true });
    expect(open.airColumn).toBe(30);
    expect(reachIn(open)).toEqual([30, 86]);
    const [l1, l2] = [readingsOf(open).l1!, readingsOf(open).l2!];
    const { lambda, e } = readingsOf(open);
    expect(l1).toBeCloseTo(lambda / 2 - 2 * e, 12);
    expect(l2 - l1).toBeCloseTo(lambda / 2, 12);
    for (const [x] of loudnessCurve(open)) expect(x >= 30 && x <= 86).toBe(true);
    for (const fork of FORKS)
      for (const [n] of resonancesOf({ ...open, fork })) {
        const there = at({ ...open, fork }, n);
        expect(readingsOf(there).resonance).toBe(n);
        expect(readingsOf(there).loudness).toBeGreaterThan(BOOMING);
      }
  });

  test("a boom by number is where the tube booms, and one that does not fit changes nothing", () => {
    for (const fork of FORKS) {
      const s = { ...BENCH, fork };
      const here = resonancesOf(s).map(([n]) => n);
      for (const o of TUBE_CASES.options) {
        const to = o.set(s);
        if (here.includes(Number(o.id))) expect(TUBE_CASES.now(to)).toBe(o.id);
        else expect(to).toBe(s);
      }
      expect(Boolean(TUBE_CASES.note!(s))).toBe(here.length < 3);
    }
  });

  test("every sum printed gives the number printed, and at a boom the echoes are in step", () => {
    let sums = 0;
    for (const open of [false, true])
      for (const fork of [...FORKS, 333.3])
        for (const temperature of [10, 28, 40])
          for (const airColumn of [31, 52.5, 80]) {
            const s: TubeState = { fork, temperature, airColumn, open };
            for (const { worked } of happensOf(s).formulas) {
              const [, sum, said] = /^\S+ = (.+) = ([\d.]+) m$/.exec(worked)!;
              const code = sum!.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
              const value = new Function(`return ${code}`)() as number;
              const places = said!.split(".")[1]?.length ?? 0;
              expect(Math.abs(value - Number(said)), worked).toBeLessThanOrEqual(
                0.5 * 10 ** -Math.min(3, places) + 1e-9,
              );
              sums++;
            }
            for (const [n, cm] of resonancesOf(s)) {
              const { echoes } = readingsOf({ ...s, airColumn: cm });
              expect(Math.abs(echoes!.late), `${n}`).toBeLessThan(1e-9);
              expect(echoes!.builds).toBeGreaterThan(2);
            }
          }
    expect(sums).toBeGreaterThan(250);
  });

  test("the unmarked fork is found from two booms read to a millimetre, and is said nowhere", () => {
    const [p] = TUBE_PUZZLES;
    if (p?.kind !== "hidden") throw new Error("it is hidden");
    for (const secret of p.secrets) {
      const s = p.start(secret);
      expect((FORKS as readonly number[]).includes(secret)).toBe(false);
      const [a, b] = peaksOf(s).map((l) => Math.round(l * 10) / 10);
      for (const by of [-0.1, 0, 0.1]) {
        const lambda = (2 * (b! + by - a!)) / 100;
        expect(Math.abs(348 / lambda - secret), String(secret)).toBeLessThanOrEqual(p.within);
      }
      expect(RESONANCE_TUBE.watch(s).value).not.toContain(String(secret));
    }
  });
});
