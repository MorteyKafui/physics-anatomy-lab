import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/ac-circuit.json";
import { acCircuit, acMoment, resonantFrequency, type AcCircuit } from "../src";

const CIRCUIT: AcCircuit = {
  volts: 6,
  hertz: 120,
  ohms: 20,
  coil: { henries: 0.05, ohms: 3 },
  farads: 10e-6,
};

describe("a resistor, a coil and a capacitor on an alternating supply", () => {
  test("agree with the circuit stepped through time until it settles", () => {
    for (const c of fixture.cases) {
      const a = acCircuit({
        volts: c.volts,
        hertz: c.hertz,
        ohms: c.ohms,
        coil: c.henries === null ? undefined : { henries: c.henries, ohms: c.coilOhms },
        farads: c.farads ?? undefined,
      });
      const name = JSON.stringify(c);
      expect(Math.abs(a.current / c.answer.current - 1), name).toBeLessThan(1e-6);
      expect(Math.abs(a.phase - c.answer.phase), name).toBeLessThan(1e-6);
      expect(Math.abs(a.capacitorVolts - c.answer.capacitorVolts), name).toBeLessThan(1e-5);
    }
  });

  test("at every moment the parts' p.d.s add up to the supply's", () => {
    for (let i = 0; i < 40; i += 1) {
      const m = acMoment(CIRCUIT, i / 3000);
      expect(m.resistor + m.coil + m.capacitor).toBeCloseTo(m.supply, 10);
    }
  });

  test("the current is most where the coil and the capacitor cancel, and in step there", () => {
    const f = resonantFrequency(0.05, 10e-6);
    const at = (hertz: number) => acCircuit({ ...CIRCUIT, hertz });
    expect(at(f).current).toBeCloseTo(6 / 23, 12);
    expect(at(f).phase).toBeCloseTo(0, 12);
    for (const share of [0.5, 0.95, 1.05, 2]) expect(at(f * share).current).toBeLessThan(6 / 23);
    expect(at(f / 2).phase).toBeLessThan(0);
    expect(at(f * 2).phase).toBeGreaterThan(0);
  });
});
