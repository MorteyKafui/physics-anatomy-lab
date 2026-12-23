import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/lamp.json";
import { lampAt, lampReadings, visibleLight, type LampCircuit } from "../src";

const { lamp } = fixture;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const on = (more: Partial<LampCircuit> = {}): LampCircuit => ({
  lamp,
  cells: 4,
  emf: 1.5,
  internalResistance: 0.25,
  lamps: 1,
  parallel: false,
  ...more,
});

describe("a filament lamp", () => {
  test("warms to where the independent model's filament comes to rest", () => {
    for (const a of fixture.alone)
      expect(rel(lampAt(lamp, a.volts).temperature, a.temperature), String(a.volts)).toBeLessThan(
        1e-6,
      );
  });

  test("takes what its label says, and nothing with nothing across it", () => {
    expect(lampAt(lamp, 6).current).toBeCloseTo(0.06, 12);
    expect(lampAt(lamp, 6).resistance).toBeCloseTo(100, 8);
    expect(lampAt(lamp, 0)).toMatchObject({ current: 0, temperature: 293 });
    // Cold it has about a twelfth of its hot resistance.
    expect(lampAt(lamp, 0).resistance).toBeCloseTo(100 * (293 / 2300) ** 1.2, 10);
  });

  test("hot, its current goes as the volts to the power 2.8 ⁄ 5.2", () => {
    // From the two power laws: T^5.2 ∝ V², and I = V ⁄ R ∝ V T^−1.2.
    const slope = Math.log(lampAt(lamp, 6).current / lampAt(lamp, 5.9).current) / Math.log(6 / 5.9);
    expect(slope).toBeCloseTo(2.8 / 5.2, 3);
  });

  test("its light agrees with Planck's law by quadrature", () => {
    for (const l of fixture.light)
      expect(rel(visibleLight(l.temperature, lamp.temperature), l.share)).toBeLessThan(1e-4);
  });
});

describe("lamps on a battery", () => {
  test("agree with the independent model, in series and in parallel", () => {
    expect(fixture.circuits.length).toBe(18);
    for (const c of fixture.circuits) {
      const r = lampReadings(on({ cells: c.cells, lamps: c.lamps, parallel: c.parallel }));
      expect(rel(r.main, c.main)).toBeLessThan(1e-8);
      for (const e of r.each) expect(rel(e.volts, c.volts)).toBeLessThan(1e-8);
    }
  });

  test("Kirchhoff's laws hold whatever is joined", () => {
    for (const lamps of [1, 2, 3])
      for (const parallel of [false, true])
        for (const out of [[], [0]]) {
          const r = lampReadings(on({ lamps, parallel, out }));
          const [volts, amps] = [r.each.map((e) => e.volts), r.each.map((e) => e.current)];
          const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
          if (parallel) {
            for (const v of volts) expect(v).toBeCloseTo(r.battery, 6);
            expect(sum(amps)).toBeCloseTo(r.main, 12);
          } else {
            expect(sum(volts)).toBeCloseTo(r.battery, 5);
            for (const i of amps) expect(i).toBeCloseTo(r.main, 12);
          }
          expect(r.battery).toBeCloseTo(6 - r.main * 1, 6);
        }
  });

  test("a lamp out of a loop stops it, and the gap has the whole battery across it", () => {
    const r = lampReadings(on({ lamps: 3, out: [1] }));
    expect(r.main).toBe(0);
    expect(r.each.map((e) => Number(e.volts.toFixed(6)))).toEqual([0, 6, 0]);
    const p = lampReadings(on({ lamps: 3, parallel: true, out: [1] }));
    expect(p.each[1]!.current).toBe(0);
    expect(p.each[0]!.current).toBeGreaterThan(0.059);
  });
});
