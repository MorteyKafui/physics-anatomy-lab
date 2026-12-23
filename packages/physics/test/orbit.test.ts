import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/orbit.json";
import {
  ASTRONOMICAL_UNIT as AU,
  circularSpeed,
  EARTH_IN_SUNS,
  escapeSpeed,
  GRAVITATION,
  JUPITER_IN_SUNS,
  keplerPeriod,
  orbitAdvance,
  orbitFrom,
  SUN_GM,
  YEAR,
} from "../src";

describe("a planet and its star", () => {
  test("it is where the independent model puts it, on every kind of path", () => {
    expect(fixture.cases.length).toBe(21);
    for (const c of fixture.cases) {
      const orbit = orbitFrom({
        gm: SUN_GM * (c.star + c.planet),
        distance: c.distance * AU,
        speed: c.speed * 1000,
      });
      for (const p of c.points) {
        const now = orbit.at(p.t * YEAR);
        const where = `${JSON.stringify([c.star, c.planet, c.distance, c.speed])} at ${p.t}`;
        // Close to the star, where it is fastest, a stepped path is the less exact of the two.
        expect(Math.hypot(now.x / AU - p.x, now.y / AU - p.y), where).toBeLessThan(2e-6);
        expect(Math.hypot(now.vx / 1000 - p.vx, now.vy / 1000 - p.vy), where).toBeLessThan(2e-4);
      }
    }
  });

  test("the Earth goes round at 29.8 km/s in a year", () => {
    const gm = SUN_GM * (1 + EARTH_IN_SUNS);
    expect(circularSpeed(gm, AU) / 1000).toBeCloseTo(29.78, 2);
    const orbit = orbitFrom({ gm, distance: AU, speed: circularSpeed(gm, AU) });
    expect(orbit.eccentricity).toBeLessThan(1e-12);
    expect(orbit.period! / YEAR).toBeCloseTo(1, 4);
    expect(JUPITER_IN_SUNS / EARTH_IN_SUNS).toBeCloseTo(317.8, 1);
    expect((EARTH_IN_SUNS * SUN_GM) / GRAVITATION / 1e24).toBeCloseTo(5.972, 3);
  });

  test("its energy and its turning never change, and it sweeps equal areas", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.4, max: 1.8, noNaN: true }),
        fc.double({ min: 0.3, max: 2, noNaN: true }),
        fc.double({ min: 0, max: 3, noNaN: true }),
        (share, au, years) => {
          const start = { gm: SUN_GM, distance: au * AU, speed: 0 };
          start.speed = share * circularSpeed(SUN_GM, start.distance);
          const now = orbitFrom(start).at(years * YEAR);
          const r = Math.hypot(now.x, now.y);
          const energy = (now.vx ** 2 + now.vy ** 2) / 2 - SUN_GM / r;
          const first = start.speed ** 2 / 2 - SUN_GM / start.distance;
          expect(Math.abs(energy - first) / (SUN_GM / start.distance)).toBeLessThan(1e-7);
          // Half of x v_y − y v_x is the area swept each second.
          expect((now.x * now.vy - now.y * now.vx) / (start.distance * start.speed)).toBeCloseTo(
            1,
            7,
          );
        },
      ),
    );
  });

  test("Kepler's third law: twice as far out, 2√2 times as long", () => {
    expect(keplerPeriod(SUN_GM, 2 * AU) / keplerPeriod(SUN_GM, AU)).toBeCloseTo(2 ** 1.5, 12);
  });

  test("at √2 times a circle's speed it is gone for good", () => {
    const speed = escapeSpeed(SUN_GM, AU);
    expect(speed / circularSpeed(SUN_GM, AU)).toBeCloseTo(Math.SQRT2, 12);
    const from = (k: number) => orbitFrom({ gm: SUN_GM, distance: AU, speed: speed * k });
    expect(from(0.99).period).toBeGreaterThan(0);
    expect(from(1.01).period).toBeUndefined();
    expect(from(1.01).furthest).toBe(Infinity);
    // The formula runs smoothly from one side to the other.
    const [a, b] = [from(1 - 1e-9).at(YEAR), from(1 + 1e-9).at(YEAR)];
    expect(Math.hypot(a.x - b.x, a.y - b.y) / AU).toBeLessThan(1e-6);
  });

  test("Einstein's gravity turns Mercury's path 43 seconds of arc a century", () => {
    const a = 0.387098 * AU;
    const turns = (100 * YEAR) / keplerPeriod(SUN_GM, a);
    const seconds = (orbitAdvance(SUN_GM, a, 0.20563) * turns * 180 * 3600) / Math.PI;
    expect(seconds).toBeCloseTo(42.98, 1);
  });

  test("what cannot be is refused", () => {
    expect(() => orbitFrom({ gm: SUN_GM, distance: 0, speed: 1 })).toThrow(RangeError);
    expect(() => orbitFrom({ gm: SUN_GM, distance: AU, speed: -1 })).toThrow(RangeError);
  });
});
