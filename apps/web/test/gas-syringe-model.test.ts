import { describe, expect, test } from "bun:test";
import { crowd, step, SYRINGE, type Hit } from "@pa/apparatus/gas-syringe";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  AIR,
  CELSIUS,
  INITIAL,
  pressureOf,
  readingsOf,
  tapped,
  VOLUME,
  type GasState,
} from "../src/app/simulations/gas-syringe/model";
import { GAS_SYRINGE } from "../src/app/simulations/gas-syringe/sim";
import { GAS_WALK } from "../src/app/simulations/gas-syringe/walk";

const found = (id: string, s: GasState, before: readonly GasState[] = [INITIAL]) =>
  GAS_SYRINGE.prompts.find((p) => p.id === id)!.found(s, before, {});

describe("the gas's numbers", () => {
  test("it opens at the room's pressure, and half the space doubles it", () => {
    expect(pressureOf(INITIAL)).toBeCloseTo(101.325, 9);
    expect(pressureOf({ ...INITIAL, volume: 25 })).toBeCloseTo(202.65, 9);
    expect(readingsOf(INITIAL).product).toBeCloseTo(101.325 * 0.05, 9);
  });

  test("nothing the controls can do takes the gauge past its end", () => {
    const worst = pressureOf({ volume: VOLUME.min, celsius: CELSIUS.max, air: AIR.max });
    expect(worst).toBeLessThan(SYRINGE.gauge);
    expect(worst).toBeGreaterThan(0.9 * SYRINGE.gauge);
  });

  test("the tap brings any set-up to the room's pressure, as near as a millilitre comes", () => {
    for (const volume of [VOLUME.min, 33.5, VOLUME.max])
      for (const celsius of [CELSIUS.min, 20, CELSIUS.max]) {
        const p = pressureOf(tapped({ volume, celsius, air: 30 }));
        // The control stops at 60 ml of air: cold and drawn right out, it could take a little more.
        expect(Math.abs(p / 101.325 - 1)).toBeLessThan(volume === VOLUME.max ? 0.08 : 0.035);
      }
  });

  test("the four things to find are where they should be", () => {
    expect(found("double", { ...INITIAL, volume: 25 })).toBe(true);
    expect(found("double", { ...INITIAL, volume: 30 })).toBe(false);
    // Hotter or with more air is not Boyle's law.
    expect(found("double", { ...INITIAL, volume: 30, celsius: 80 })).toBe(false);
    expect(found("heat", { ...INITIAL, celsius: 60 })).toBe(true);
    expect(found("heat", { ...INITIAL, celsius: 60, volume: 40 })).toBe(false);
    expect(found("less", { ...INITIAL, air: 25 })).toBe(true);
    const hot = { ...INITIAL, celsius: 60, volume: 57 };
    expect(found("same", hot)).toBe(true);
    expect(found("same", { ...hot, volume: 50 })).toBe(false);
  });

  test("Boyle's law holds for a slow push and breaks for a quick one", () => {
    for (const s of [INITIAL, { volume: 25, celsius: 80, air: 50 }]) {
      const [quick, slow] = survey(GAS_WALK, s).stretches;
      expect([quick!.holds, slow!.holds]).toEqual([false, true]);
    }
    const fast = judge(GAS_WALK, INITIAL, 0.5);
    expect(fast.gap).toBeGreaterThan(30);
    expect(fast.matters.map((e) => e.id)).toEqual(["warm"]);
    expect(fast.safe.map((e) => e.id)).toEqual(["pull"]);
  });
});

describe("the molecules", () => {
  /** Blows on the plunger, each by how hard it lands, over a long time. */
  const push = (count: number, length: number, speed: number) => {
    const all = crowd(count);
    let sum = 0;
    for (let i = 0; i < 4000; i++) {
      const hits: Hit[] = [];
      const before = all.map((m) => m.vx);
      step(all, (0.002 * speed) / length, 0.002 * speed, hits);
      // Each molecule that turned at the plunger gave it twice its speed along the barrel.
      sum += all.reduce(
        (t, m, i) => t + (before[i]! > 0 && m.vx < 0 ? 2 * before[i]! * speed : 0),
        0,
      );
    }
    return sum;
  };

  test("stay inside, and their speeds are spread as Maxwell's are", () => {
    const all = crowd(4000);
    const square = all.reduce((t, m) => t + m.vx ** 2 + m.vy ** 2, 0) / all.length;
    expect(Math.abs(square / 2 - 1)).toBeLessThan(0.05);
    step(all, 0.7, 0.9);
    for (const m of all) expect(m.x >= 0 && m.x <= 1 && m.y >= 0 && m.y <= 1).toBe(true);
  });

  test("push as the gas law says: twice in half the space, and with the square of their speed", () => {
    const usual = push(300, 1, 1);
    expect(push(300, 0.5, 1) / usual).toBeCloseTo(2, 1);
    expect(push(300, 1, 1.5) / usual).toBeCloseTo(2.25, 1);
  });
});
