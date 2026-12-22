import { describe, expect, test } from "bun:test";

import {
  correctMixturesBench,
  correctSolidBench,
  hotAtPour,
  hotSolid,
  methodOfMixtures,
  mixturesPeak,
  scenarioFor,
  solidPeak,
  solidWorldFor,
  thermometerTruth,
} from "../src";

// The benches a what-if scenario changes, against the balance worked by hand: heat lost by the hot
// body = heat gained by the water and the calorimeter, with no loss to the room. The bench loses a
// little, so its highest sits just below that when hot is above the room.
const C_WATER = 4200;
const cal = methodOfMixtures.calorimeter;
const calHeat = cal.mass * cal.specificHeatCapacity;

describe("a what-if scenario on the mixtures benches", () => {
  for (const { V, hot, room } of [
    { V: 40, hot: 65, room: 28 },
    { V: 100, hot: 90, room: 20 },
    { V: 20, hot: 40, room: 35 },
  ])
    test(`water: ${V} cm³ at ${room} °C, hot at ${hot} °C`, () => {
      const env = { room, hot };
      const bench = { ...correctMixturesBench(V), env };
      expect(hotAtPour(0, env)).toBeCloseTo(hot, 9);
      expect(thermometerTruth({ ...bench, pouredAfter: null }, 0)).toBe(room);
      const mh = (methodOfMixtures.hot.volume / 1000) * C_WATER;
      const mc = (V / 1000) * C_WATER + calHeat;
      const ideal = (mh * hot + mc * room) / (mh + mc);
      const rise = mixturesPeak(bench).temperature - room;
      expect(rise).toBeLessThan((ideal - room) * 1.005);
      expect(rise).toBeGreaterThan((ideal - room) * 0.93);
    });

  for (const { c, mass, water } of [
    { c: 390, mass: 100, water: 50 },
    { c: 900, mass: 200, water: 30 },
    { c: 450, mass: 50, water: 100 },
  ])
    test(`solid: ${mass} g of c = ${c} into ${water} g`, () => {
      const world = solidWorldFor({ c, mass, water })!;
      const room = methodOfMixtures.room;
      const ms = (mass / 1000) * c;
      const mc = (water / 1000) * C_WATER + calHeat;
      const ideal = (ms * hotSolid.boiling + mc * room) / (ms + mc);
      const rise = solidPeak(correctSolidBench(world)).temperature - room;
      expect(rise).toBeLessThan((ideal - room) * 1.005);
      expect(rise).toBeGreaterThan((ideal - room) * 0.9);
    });

  test("an event that is not this practical's whole scenario changes nothing", () => {
    const e = (data: unknown) => ({ kind: "scenario.set", data }) as never;
    expect(scenarioFor(e({ experiment: "a", set: { x: 1 } }), "a", ["x"])).toEqual({ x: 1 });
    expect(scenarioFor(e({ experiment: "b", set: { x: 1 } }), "a", ["x"])).toBeUndefined();
    expect(scenarioFor(e({ experiment: "a", set: {} }), "a", ["x"])).toBeUndefined();
    expect(scenarioFor(e({ experiment: "a", set: { x: NaN } }), "a", ["x"])).toBeUndefined();
    expect(solidWorldFor({ c: 1, mass: 100, water: 50 })).toBeUndefined();
  });
});
