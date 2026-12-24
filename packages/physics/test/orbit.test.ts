import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/orbit.json";
import {
  ASTRONOMICAL_UNIT as AU,
  circularSpeed,
  EARTH_GM,
  EARTH_IN_SUNS,
  EARTH_RADIUS,
  EARTH_TURN,
  escapeSpeed,
  fociApart,
  GRAVITATION,
  gravityPull,
  halfHeightOf,
  JUPITER_IN_SUNS,
  keplerPeriod,
  meetsSurface,
  MOON_IN_EARTHS,
  orbitAdvance,
  orbitFrom,
  starRadius,
  straightOn,
  straightTo,
  SUN_GM,
  SUN_RADIUS,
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

  test("a satellite is where the independent model puts it, until it lands or gravity stops", () => {
    expect(fixture.satellites.length).toBe(10);
    let landed = 0;
    for (const c of fixture.satellites) {
      const orbit = orbitFrom({
        gm: EARTH_GM,
        distance: c.distance * 1000,
        speed: c.speed * 1000,
      });
      const name = JSON.stringify([c.distance, c.speed, c.off]);
      const off = c.off === null ? Infinity : c.off * 3600;
      const cut = c.off === null ? undefined : orbit.at(off);
      for (const p of c.points) {
        const t = p.t * 3600;
        const now = cut && t > off ? straightOn(cut, t - off) : orbit.at(t);
        expect(Math.hypot(now.x / 1000 - p.x, now.y / 1000 - p.y), name).toBeLessThan(0.01);
        expect(Math.hypot(now.vx / 1000 - p.vx, now.vy / 1000 - p.vy), name).toBeLessThan(1e-5);
      }
      const ground = cut ? straightTo(cut, EARTH_RADIUS, "in") : meetsSurface(orbit, EARTH_RADIUS);
      const lands = ground === undefined ? undefined : (ground + (cut ? off : 0)) / 3600;
      if (c.lands === null) expect(lands, name).toBeUndefined();
      else {
        landed++;
        expect(lands!, name).toBeCloseTo(c.lands, 7);
      }
    }
    expect(landed).toBe(4);
  });

  test("a day out, a satellite keeps over one place: 42 164 km from the middle", () => {
    const r = Math.cbrt(EARTH_GM * (EARTH_TURN / 2 / Math.PI) ** 2);
    expect(r / 1000).toBeCloseTo(42164, 0);
    expect(circularSpeed(EARTH_GM, r) / 1000).toBeCloseTo(3.075, 3);
    expect(1 / MOON_IN_EARTHS).toBeCloseTo(81.3, 1);
  });

  test("the pull, the ellipse's axes and its foci", () => {
    // At the ground it is the weight: 9.8 N for each kilogram.
    expect(gravityPull(EARTH_GM / GRAVITATION, 1, EARTH_RADIUS)).toBeCloseTo(9.798, 3);
    // 5, 4, 3: half the length, half the height, and from the middle to a focus.
    expect(halfHeightOf(5, 0.6)).toBeCloseTo(4, 12);
    expect(fociApart(5, 0.6)).toBeCloseTo(6, 12);
    // The two distances from the foci always add up to the whole length.
    const orbit = orbitFrom({ gm: SUN_GM, distance: AU, speed: 25000 });
    const apart = fociApart(orbit.halfWidth!, orbit.eccentricity);
    for (const share of [0, 0.1, 0.37, 0.5, 0.8]) {
      const { x, y } = orbit.at(share * orbit.period!);
      // It starts at the furthest point, so the empty focus is on that side.
      const sum = Math.hypot(x, y) + Math.hypot(x - apart, y);
      expect(sum / (2 * orbit.halfWidth!)).toBeCloseTo(1, 9);
    }
  });

  test("a heavier star is bigger, and the Sun is its own size", () => {
    expect(starRadius(1)).toBe(SUN_RADIUS);
    expect(starRadius(2) / SUN_RADIUS).toBeCloseTo(1.741, 3);
  });

  test("what cannot be is refused", () => {
    expect(() => orbitFrom({ gm: SUN_GM, distance: 0, speed: 1 })).toThrow(RangeError);
    expect(() => orbitFrom({ gm: SUN_GM, distance: AU, speed: -1 })).toThrow(RangeError);
  });
});
