import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/photoelectric.json";
import {
  energyAt,
  fastest,
  flightOf,
  freed,
  photocurrent,
  photonEnergy,
  shareOver,
  stoppingVoltage,
  threshold,
} from "../src";

const SODIUM = { wavelength: 400, power: 0.005, plate: 2.36, collector: 2.36 };

describe("light on a metal", () => {
  test("the current agrees with electrons flown across one energy at a time", () => {
    for (const c of fixture.cases) {
      const now = photocurrent(c, c.volts);
      expect(Math.abs(now - c.current), JSON.stringify(c)).toBeLessThanOrEqual(1e-6 * c.current);
    }
  });

  test("the current stops where the fastest electrons just fail to arrive", () => {
    for (const s of fixture.stops) {
      expect(stoppingVoltage(s)).toBeCloseTo(s.volts, 6);
      expect(photocurrent({ ...s, power: 0.01 }, s.volts - 1e-6)).toBe(0);
      expect(photocurrent({ ...s, power: 0.01 }, s.volts + 1e-3)).toBeGreaterThan(0);
    }
  });

  test("too long a wave frees nothing, however bright", () => {
    const edge = threshold(2.36);
    expect(fastest({ ...SODIUM, wavelength: edge + 1 })).toBe(0);
    expect(photocurrent({ ...SODIUM, wavelength: edge + 1, power: 1e3 }, 5)).toBe(0);
    expect(photocurrent({ ...SODIUM, wavelength: edge - 5 }, 5)).toBeGreaterThan(0);
  });

  test("brighter light frees more electrons, none of them faster", () => {
    const bright = { ...SODIUM, power: 0.01 };
    expect(freed(bright) / freed(SODIUM)).toBeCloseTo(2, 12);
    expect(fastest(bright)).toBe(fastest(SODIUM));
    expect(stoppingVoltage(bright)).toBe(stoppingVoltage(SODIUM));
  });

  test("the energies' spread is whole at nothing to climb and gone at the most", () => {
    expect([shareOver(1.5, -1), shareOver(1.5, 0), shareOver(1.5, 1.5)]).toEqual([1, 1, 0]);
    expect(shareOver(1.5, 0.75)).toBeCloseTo(0.5, 12);
    expect(photonEnergy(550)).toBeCloseTo(2.254, 3);
  });

  test("an electron arrives if it can climb, and turns back if it cannot", () => {
    for (const [energy, climb] of [
      [1, -2],
      [1, 0],
      [1, 0.99],
      [1, 1.5],
      [0.2, 3],
    ] as const) {
      const f = flightOf(energy, climb);
      expect(f.arrives).toBe(energy >= climb);
      expect(f.at(f.time)).toBeCloseTo(f.arrives ? 1 : 0, 10);
      const highest = Math.max(...Array.from({ length: 200 }, (_, i) => f.at((f.time * i) / 200)));
      expect(highest).toBeLessThan(1);
      if (!f.arrives) expect(highest).toBeCloseTo(energy / climb, 3);
    }
  });

  test("a share of the electrons have less than the energy it gives", () => {
    for (const share of [0.1, 0.5, 0.9])
      expect(1 - shareOver(2, energyAt(2, share))).toBeCloseTo(share, 9);
  });
});
