import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/capacitor.json";
import { chargingAt, discCapacitance, EPSILON_0, plateCapacitance, timeConstant } from "../src";

describe("two round plates", () => {
  test("Love's equation agrees with rings of charge on each plate, near and far", () => {
    for (const p of fixture.plates)
      expect(
        Math.abs(discCapacitance(p.radius, p.gap) / p.capacitance - 1),
        `${p.radius} m, ${p.gap} m apart`,
      ).toBeLessThan(1e-3);
  });

  test("close together it is Kirchhoff's result, and far apart two discs in turn", () => {
    const k = 0.02;
    const kirchhoff = EPSILON_0 * (Math.PI / k + Math.log((16 * Math.PI) / k) - 1);
    expect(discCapacitance(1, k) / kirchhoff).toBeCloseTo(1, 2);
    expect(discCapacitance(1, 1e4) / (4 * EPSILON_0)).toBeCloseTo(1, 3);
  });

  test("always more than the simple formula, and nearer to it the closer the plates are", () => {
    const over = [0.05, 0.02, 0.005, 0.002].map(
      (d) => discCapacitance(0.1, d) / plateCapacitance(0.1, d),
    );
    expect(over.every((v) => v > 1)).toBe(true);
    expect([...over].sort((a, b) => b - a)).toEqual(over);
    expect(over.at(-1)!).toBeLessThan(1.05);
  });

  test("a slab multiplies what is straight between the plates", () => {
    const [air, glass] = [discCapacitance(0.1, 0.004), discCapacitance(0.1, 0.004, 6)];
    expect(glass - air).toBeCloseTo(5 * plateCapacitance(0.1, 0.004), 20);
    expect(() => discCapacitance(0.1, 0)).toThrow(RangeError);
  });
});

describe("charging and emptying", () => {
  test("agree with the circuit integrated step by step", () => {
    for (const c of fixture.charging) {
      const now = chargingAt(c, c.t);
      expect(now.volts).toBeCloseTo(c.volts, 8);
      expect(now.current).toBeCloseTo(c.current, 12);
      expect(now.charge).toBeCloseTo(c.charge, 11);
    }
  });

  test("after one time constant 63% is there, and 37% is left", () => {
    const c = { emf: 10, ohms: 1e4, farads: 1e-3, from: 0 };
    expect(timeConstant(c)).toBe(10);
    expect(chargingAt(c, 10).volts).toBeCloseTo(10 * (1 - Math.exp(-1)), 12);
    expect(chargingAt({ ...c, emf: 0, from: 10 }, 10).volts).toBeCloseTo(10 * Math.exp(-1), 12);
    expect(chargingAt(c, 0).current).toBeCloseTo(1e-3, 15);
    expect(() => chargingAt(c, -1)).toThrow(RangeError);
  });
});
