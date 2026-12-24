import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/gas.json";
import {
  averageSpeed,
  gasAmount,
  gasPressure,
  gasVolume,
  GASES,
  speedShare,
  squeeze,
  vanDerWaalsPressure,
} from "../src";

const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const n = gasAmount(101325, 50e-6, 293.15);
const push = { moles: n, wall: 293.15, radius: fixture.radius, from: 50e-6, to: 25e-6 };

describe("a gas at rest", () => {
  test("its pressure is what its molecules' energy gives", () => {
    for (const s of fixture.still) {
      expect(rel(gasPressure(s.moles, s.kelvin, s.volume), s.pressure)).toBeLessThan(1e-12);
      expect(rel(gasVolume(s.moles, s.kelvin, s.pressure), s.volume)).toBeLessThan(1e-12);
    }
    expect(gasPressure(n, 293.15, 50e-6)).toBeCloseTo(101325, 6);
  });

  test("its molecules' speeds are Maxwell's: they add up to all of them, about the right average", () => {
    for (const s of fixture.speeds) {
      expect(rel(averageSpeed(s.kelvin), s.average)).toBeLessThan(1e-9);
      let [all, mean] = [0, 0];
      for (let v = 0.5; v < 4000; v += 1) {
        all += speedShare(s.kelvin, v);
        mean += v * speedShare(s.kelvin, v);
      }
      expect(all).toBeCloseTo(1, 8);
      expect(rel(mean, s.average)).toBeLessThan(1e-6);
    }
  });

  test("near room pressure the pull between molecules is a small part of a percent", () => {
    const real = vanDerWaalsPressure(n, 293.15, 50e-6);
    expect(real / 101325 - 1).toBeLessThan(0);
    expect(rel(real, 101325)).toBeLessThan(0.002);
    expect(() => vanDerWaalsPressure(1, 300, 1e-5)).toThrow(RangeError);
  });
});

describe("a gas squeezed", () => {
  test("agrees within 1% with a gas solved shell by shell, quick or slow", () => {
    for (const s of fixture.squeezes)
      expect(
        rel(squeeze({ ...s, radius: fixture.radius }).temperature, s.temperature),
        `${s.seconds} s`,
      ).toBeLessThan(0.01);
  });

  test("very quickly it is adiabatic, and very slowly isothermal", () => {
    // T V^0.4 stays the same.
    expect(rel(squeeze({ ...push, seconds: 1e-5 }).temperature, 293.15 * 2 ** 0.4)).toBeLessThan(
      1e-3,
    );
    expect(rel(squeeze({ ...push, seconds: 1e5 }).pressure, 2 * 101325)).toBeLessThan(1e-5);
  });

  test("the slower it goes the less it warms, and pulled out it cools", () => {
    const warm = [0.01, 0.1, 1, 10, 100].map(
      (seconds) => squeeze({ ...push, seconds }).temperature,
    );
    for (let i = 1; i < warm.length; i++) expect(warm[i]!).toBeLessThan(warm[i - 1]!);
    expect(squeeze({ ...push, to: 60e-6, seconds: 0.5 }).temperature).toBeLessThan(293.15);
  });

  test("its steps are fine enough", () => {
    for (const seconds of [0.05, 2, 60])
      expect(
        rel(squeeze({ ...push, seconds }).pressure, squeeze({ ...push, seconds }, 4000).pressure),
      ).toBeLessThan(1e-4);
  });
});

describe("a light gas and a heavy one", () => {
  test("agree with the shells and with the speeds added up, as air does", () => {
    expect(fixture.others.map((o) => o.gas)).toEqual(["helium", "co2"]);
    for (const o of fixture.others) {
      const gas = GASES[o.gas as "helium" | "co2"];
      expect(rel(averageSpeed(293.15, gas.molarMass), o.average)).toBeLessThan(1e-7);
      for (const s of o.squeezes)
        expect(
          rel(squeeze({ ...s, radius: fixture.radius, gas }).temperature, s.temperature),
          `${o.gas} ${s.seconds} s`,
          // Hot, thin helium spreads heat faster than one conductivity says: 2% out in a twentieth of
          // a second, and within 1% from half a second, the quickest the simulation goes.
        ).toBeLessThan(s.seconds < 0.5 ? 0.025 : 0.01);
    }
  });

  test("have the same energy in each molecule, so the lighter goes faster by the root of the mass", () => {
    const [light, heavy] = [GASES.helium.molarMass, GASES.co2.molarMass];
    const ratio = averageSpeed(300, light) / averageSpeed(300, heavy);
    expect(ratio).toBeCloseTo(Math.sqrt(heavy / light), 12);
  });

  test("are both near an ideal gas at the room's pressure, carbon dioxide least", () => {
    const off = (gas: keyof typeof GASES) =>
      Math.abs(vanDerWaalsPressure(n, 293.15, 50e-6, GASES[gas]) / 101325 - 1);
    for (const gas of Object.keys(GASES) as (keyof typeof GASES)[]) {
      expect(off(gas)).toBeLessThan(0.006);
      expect(off(gas)).toBeLessThanOrEqual(off("co2"));
    }
  });
});
