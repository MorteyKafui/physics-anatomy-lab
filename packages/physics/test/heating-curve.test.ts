import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/heating-curve.json";
import { FUSION, heatingAt, heatingStages, ICE_HEAT, VAPORISATION, WATER_HEAT } from "../src";

const ICE = { mass: 0.2, start: -20, power: 300, loss: 0.5, room: 20 };

describe("ice heated until it has gone", () => {
  test("agrees with the heat in it followed by an ODE solver", () => {
    for (const run of fixture.runs)
      for (const [i, t] of run.times.entries()) {
        const [now, want] = [heatingAt(run, t), run.moments[i]!];
        const name = `${run.power} W, ${run.loss} W/°C, ${t} s`;
        expect(Math.abs(now.temperature - want.temperature), name).toBeLessThan(0.01);
        expect(Math.abs(1 - now.ice / run.mass - want.melted), name).toBeLessThan(1e-4);
        expect(Math.abs(now.steam / run.mass - want.boiled), name).toBeLessThan(1e-4);
      }
  });

  test("with nothing lost each stage takes Q ÷ P", () => {
    const times = heatingStages({ ...ICE, loss: 0 }).map((s) => s.to - s.from);
    const each = [ICE_HEAT * 20, FUSION, WATER_HEAT * 100, VAPORISATION];
    for (const [i, q] of each.entries()) expect(times[i]!).toBeCloseTo((0.2 * q) / 300, 8);
  });

  test("the heat given is all accounted for, and none of the water", () => {
    for (let t = 0; t < 3000; t += 77) {
      const m = heatingAt(ICE, t);
      expect(m.iceWarmed + m.melted + m.waterWarmed + m.boiled + m.lost).toBeCloseTo(m.given, 6);
      expect(m.ice + m.water + m.steam).toBeCloseTo(0.2, 12);
    }
    // Colder than the room it gains heat, and hotter it loses it.
    expect(heatingAt(ICE, 100).lost).toBeLessThan(0);
    expect(heatingAt(ICE, 2000).lost).toBeGreaterThan(0);
  });

  test("a heater too weak never boils it: it stops at the room and P ÷ k", () => {
    const weak = { ...ICE, power: 30 };
    expect(heatingStages(weak).map((s) => s.stage)).toEqual(["ice", "melting", "water"]);
    expect(heatingAt(weak, 1e6).temperature).toBeCloseTo(80, 6);
    expect(heatingStages({ ...ICE, power: 41 }).at(-1)!.stage).toBe("gone");
  });

  test("once it has gone the heater is off", () => {
    const end = heatingStages(ICE).at(-1)!.from;
    expect(heatingAt(ICE, end + 500)).toEqual(heatingAt(ICE, end + 5));
    expect(heatingAt(ICE, end + 5).steam).toBeCloseTo(0.2, 12);
  });
});
