import { describe, expect, test } from "bun:test";

import { benchPeriod, simplePendulum } from "@pa/experiments";
import { ANTICIPATED_EVENT } from "@pa/instruments";
import { gFromPeriod, periodExact } from "@pa/physics";

import { coachDemo } from "../src/app/_landing/coach-demo";
import { coachLine, reading } from "../src/app/_landing/time-it";

const deg = (d: number) => (d * Math.PI) / 180;

describe("Time it yourself (landing page brief, decision 4)", () => {
  test("the readings are the exact period and the g it gives, counting from zero", () => {
    const r = reading(deg(8), 0);
    const T = periodExact({ length: 0.8, g: 9.81, amplitude: deg(8) });
    expect(r.swingDeg).toBe(8);
    expect(r.period).toBe(T);
    expect(r.g).toBe(gFromPeriod(0.8, T));
  });

  test("counting from one times 19 swings over 20, and g comes out about 11% high", () => {
    const one = reading(deg(8), 1);
    expect(one.period).toBeCloseTo((reading(deg(8), 0).period * 19) / 20, 12);
    expect(coachLine(one, 1).text).toBe(
      "You started the count at one, so you timed 19 swings and divided by 20. Your g is about 11% too high. Start the count at zero.",
    );
  });

  test("a swing wider than 10° is pointed out; a careful one is praised with its real error", () => {
    expect(coachLine(reading(deg(20), 0), 0).good).toBe(false);
    const careful = coachLine(reading(deg(8), 0), 0);
    expect(careful.good).toBe(true);
    const off = (Math.abs(reading(deg(8), 0).g - 9.81) / 9.81) * 100;
    expect(careful.text).toContain(`within ${off.toFixed(1)}%`);
  });
});

describe("Caught the moment it happens", () => {
  test("its times are the lab's example readings, and the lab's own rule finds the slip", () => {
    const demo = coachDemo();
    expect(demo.rows.map((r) => r.l)).toEqual(["0.900", "0.800"]);
    for (const r of demo.rows) {
      const exact = simplePendulum.swings * benchPeriod(9.81, Number(r.l));
      // Two timings by hand: near the exact time, and not the same reading twice.
      expect(r.t1).not.toBe(r.t2);
      for (const time of [r.t1, r.t2])
        expect(Math.abs(Number(time) - exact)).toBeLessThan(
          4 * Math.SQRT2 * ANTICIPATED_EVENT.delaySd,
        );
      expect(Number(r.t)).toBeCloseTo((Number(r.t1) + Number(r.t2)) / 2, 9);
      expect(Number(r.T)).toBeCloseTo(Number(r.t) / simplePendulum.swings, 3);
    }
    const mean = demo.rows[1]!.t;
    expect(demo.fixed).toBe(mean);
    expect(demo.slip).toMatch(/^\d+\.\d{2}$/);
    expect(Math.abs(Number(demo.slip) - Number(mean))).toBeLessThanOrEqual(0.005 + 1e-9);
    expect(demo.title).toBe(`Row 2, mean t: ${demo.slip} needs 3 decimal places`);
  });
});
