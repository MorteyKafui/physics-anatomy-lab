import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/lamp.json";
import { lampAt, lampReadings, visibleLight, type LampCircuit, type LampJoin } from "../src";

const { lamp } = fixture;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const on = (more: Partial<LampCircuit> = {}): LampCircuit => ({
  lamp,
  cells: 4,
  emf: 1.5,
  internalResistance: 0.25,
  lamps: 1,
  join: "series",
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

const JOINS = ["series", "parallel", "then", "beside"] as const;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe("lamps on a battery", () => {
  test("agree with the independent model, however they are joined, on fresh cells and worn", () => {
    expect(fixture.circuits.length).toBe(32);
    for (const c of fixture.circuits) {
      const r = lampReadings(on({ ...c, join: c.join as LampJoin }));
      const name = `${c.cells} ${c.internalResistance} ${c.lamps} ${c.join}`;
      expect(rel(r.main, c.main), name).toBeLessThan(1e-8);
      r.each.forEach((e, i) => expect(rel(e.volts, c.volts[i]!), name).toBeLessThan(1e-8));
    }
  });

  test("Kirchhoff's laws hold whatever is joined, unscrewed or worn", () => {
    for (const lamps of [1, 2, 3])
      for (const join of JOINS)
        for (const out of [[], [0], [1], [2]])
          for (const internalResistance of [0.25, 5]) {
            if ((join === "then" || join === "beside") && lamps !== 3) continue;
            const r = lampReadings(on({ lamps, join, out, internalResistance }));
            const v = r.each.map((e) => e.volts);
            const i = r.each.map((e) => e.current);
            // Every path from plus to minus, and what the battery gives to all of them.
            const paths = {
              series: [v],
              parallel: v.map((x) => [x]),
              then: [
                [v[0]!, v[1]!],
                [v[0]!, v[2]!],
              ],
              beside: [[v[0]!, v[1]!], [v[2]!]],
            }[join];
            for (const p of paths) expect(sum(p)).toBeCloseTo(r.battery, 5);
            const main = {
              series: i[0]!,
              parallel: sum(i),
              then: i[0]!,
              beside: i[0]! + (i[2] ?? 0),
            }[join];
            expect(main).toBeCloseTo(r.main, 11);
            if (join === "then") expect(i[1]! + i[2]!).toBeCloseTo(i[0]!, 11);
            if (join === "beside") expect(i[0]).toBeCloseTo(i[1]!, 11);
            expect(r.battery).toBeCloseTo(6 - r.main * 4 * internalResistance, 6);
          }
  });

  test("a lamp out of a loop stops it, and the gap has the whole battery across it", () => {
    const r = lampReadings(on({ lamps: 3, out: [1] }));
    expect(r.main).toBe(0);
    expect(r.each.map((e) => Number(e.volts.toFixed(6)))).toEqual([0, 6, 0]);
    const p = lampReadings(on({ lamps: 3, join: "parallel", out: [1] }));
    expect(p.each[1]!.current).toBe(0);
    expect(p.each[0]!.current).toBeGreaterThan(0.059);
  });

  test("with the switch open nothing flows, and the battery shows its whole emf", () => {
    for (const join of JOINS) {
      const r = lampReadings(on({ lamps: 3, join, open: true, internalResistance: 5 }));
      expect(r.main).toBeLessThan(1e-10);
      expect(r.battery).toBeCloseTo(6, 8);
      for (const e of r.each) expect(e.volts).toBeLessThan(1e-8);
    }
  });

  test("the first of a mixed three carries both others' current, and three need a third", () => {
    const [one, two, three] = lampReadings(on({ lamps: 3, join: "then" })).each;
    expect(one!.current).toBeCloseTo(2 * two!.current, 11);
    expect(two!.current).toBeCloseTo(three!.current, 12);
    expect(() => lampReadings(on({ lamps: 2, join: "then" }))).toThrow(RangeError);
  });
});
