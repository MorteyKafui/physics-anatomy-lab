import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/projectile.json";
import {
  AIR_DENSITY,
  dropBall,
  firstMeeting,
  fly,
  forcesInFlight,
  rangeNoAir,
  type Launch,
} from "../src";

const STEEL = { mass: 0.0642, diameter: 0.025 };
const LIGHT = { mass: 0.0027, diameter: 0.04 };
const of = (over: Partial<Launch> = {}): Launch => ({
  ball: STEEL,
  speed: 4,
  angle: Math.PI / 4,
  height: 0.15,
  g: fixture.g,
  air: AIR_DENSITY,
  ...over,
});

describe("a ball in the air", () => {
  test("flies and lands as the independent model says, with air and without", () => {
    expect(fixture.cases.length).toBe(64);
    for (const c of fixture.cases) {
      const flight = fly(of({ ...c, ball: c }));
      expect(Math.abs(flight.landing.x - c.range)).toBeLessThan(1e-7);
      expect(Math.abs(flight.landing.t - c.time)).toBeLessThan(1e-7);
      for (const p of c.points) {
        const now = flight.at(p.t);
        for (const key of ["x", "y", "vx", "vy"] as const)
          expect(Math.abs(now[key] - p[key])).toBeLessThan(1e-7);
      }
    }
  });

  test("with no air it is the parabola, whatever the ball", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 20, noNaN: true }),
        fc.double({ min: 0, max: 1.4, noNaN: true }),
        fc.double({ min: 0.05, max: 2, noNaN: true }),
        fc.constantFrom(STEEL, LIGHT),
        (speed, angle, height, ball) => {
          const flight = fly(of({ speed, angle, height, ball, air: 0 }));
          expect(flight.landing.x).toBeCloseTo(rangeNoAir(speed, angle, height, fixture.g), 9);
          const up = speed * Math.sin(angle);
          expect(flight.top.y).toBeCloseTo(height + (up * up) / (2 * fixture.g), 9);
        },
      ),
    );
  });

  test("the air only ever shortens a steel ball's flight, and a light one's far more", () => {
    for (const degrees of [10, 30, 45, 60, 80]) {
      const angle = (degrees * Math.PI) / 180;
      const free = rangeNoAir(4, angle, 0.15, fixture.g);
      const steel = fly(of({ angle })).landing.x;
      const light = fly(of({ angle, ball: LIGHT })).landing.x;
      expect(steel).toBeLessThan(free);
      expect(free - light).toBeGreaterThan(10 * (free - steel));
    }
  });

  test("leaving out the drag leaves only the air's lift, which carries it a little further", () => {
    const free = rangeNoAir(4, Math.PI / 4, 0.15, fixture.g);
    const lifted = fly(of({ ball: LIGHT }), { drag: false }).landing.x;
    expect(lifted / free).toBeGreaterThan(1.01);
    expect(lifted / free).toBeLessThan(1.03);
  });

  test("before it leaves it is at the launcher, and after it lands it stays", () => {
    const flight = fly(of());
    expect(flight.at(0)).toMatchObject({ x: 0, y: 0.15 });
    expect(flight.at(99)).toEqual(flight.landing);
    expect(flight.landing.y).toBe(0);
    // Launched level, it is never higher than it started.
    expect(fly(of({ angle: 0 })).top.y).toBeCloseTo(0.15, 12);
  });

  test("it meets a target that drops, or hangs still, when the independent model says", () => {
    const { hung, meetings } = fixture;
    let hits = 0;
    for (const c of meetings) {
      const launch = of({ ...c, height: hung.height });
      const flight = fly(launch);
      const fall = dropBall({ ball: c.target, height: hung.y, g: c.g, air: c.air });
      const t = firstMeeting(
        flight.at,
        (time) => ({ x: hung.x, y: c.falls ? fall.at(time).y : hung.y }),
        (c.ball.diameter + c.target.diameter) / 2,
        flight.landing.t,
      );
      expect(t === undefined).toBe(c.met === null);
      if (t === undefined || !c.met) continue;
      hits++;
      expect(Math.abs(t - c.met.t)).toBeLessThan(1e-6);
      const now = flight.at(t);
      expect(Math.abs(now.x - c.met.x)).toBeLessThan(1e-5);
      expect(Math.abs(now.y - c.met.y)).toBeLessThan(1e-5);
      const { acceleration } = forcesInFlight(launch, now);
      expect(Math.abs(acceleration.x - c.met.ax)).toBeLessThan(1e-4);
      expect(Math.abs(acceleration.y - c.met.ay)).toBeLessThan(1e-4);
    }
    expect(hits).toBeGreaterThanOrEqual(8);
    expect(hits).toBeLessThan(meetings.length);
  });

  test("the forces on it give it its acceleration, and with no air only its weight is left", () => {
    const launch = of({ ball: LIGHT });
    const now = fly(launch).at(0.2);
    const f = forcesInFlight(launch, now);
    const moved = LIGHT.mass + (AIR_DENSITY * (Math.PI / 6) * LIGHT.diameter ** 3) / 2;
    expect(f.drag.x / moved).toBeCloseTo(f.acceleration.x, 9);
    expect((f.lift - f.weight + f.drag.y) / moved).toBeCloseTo(f.acceleration.y, 9);
    const free = forcesInFlight({ ...launch, air: 0 }, now);
    expect([free.drag.x, free.drag.y, free.lift].map(Math.abs)).toEqual([0, 0, 0]);
    expect(free.acceleration.y).toBeCloseTo(-fixture.g, 12);
  });

  test("what cannot be is refused", () => {
    expect(() => fly(of({ speed: 0 }))).toThrow(RangeError);
    expect(() => fly(of({ angle: 2 }))).toThrow(RangeError);
    expect(() => fly(of({ ball: { mass: 1e-6, diameter: 0.04 } }))).toThrow("lighter than the air");
  });
});
