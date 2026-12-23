import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  ANGLE,
  BALL_IDS,
  BALLS,
  furthestOf,
  HEIGHT,
  INITIAL,
  readingsOf,
  SPEED,
} from "../src/app/simulations/projectile-launcher/model";
import { PROJECTILE_LAUNCHER } from "../src/app/simulations/projectile-launcher/sim";
import { LAUNCH_WALK } from "../src/app/simulations/projectile-launcher/walk";

const run = PROJECTILE_LAUNCHER.run!;
const setups = [ANGLE.min, 30, 45, ANGLE.max].flatMap((angle) =>
  [SPEED.min, SPEED.max].flatMap((speed) =>
    [HEIGHT.min, HEIGHT.max].flatMap((height) =>
      BALL_IDS.flatMap((ball) => [true, false].map((air) => ({ angle, speed, height, ball, air }))),
    ),
  ),
);

describe("the projectile launcher's numbers", () => {
  test("the steel ball has the mass its size and steel's density give", () => {
    expect(BALLS.steel.mass * 1000).toBeCloseTo(64.2, 1);
  });

  test("whatever is chosen, the ball lands on the paper and stays on every graph's paper", () => {
    for (const s of setups) {
      const r = readingsOf(s);
      expect(r.range).toBeLessThan(3.1);
      expect(r.time).toBeLessThan(run.span as number);
      for (const track of run.tracks) {
        const [lo, hi] = track.range(s);
        for (let t = 0; t <= r.time; t += 0.011)
          for (const line of track.lines) {
            const v = line.at(s, t);
            expect(v >= lo && v <= hi, `${track.id} ${t} ${JSON.stringify(s)}`).toBe(true);
          }
        // Nothing is drawn after it has landed.
        expect(track.lines[0].at(s, r.time + 0.01)).toBeNaN();
      }
      expect(run.ends!.at(s)).toBe(r.time);
    }
  });

  test("from above the bench the best angle is under 45°, and nearer it the faster the ball", () => {
    const best = (speed: number) => furthestOf({ ...INITIAL, speed, air: false })[0];
    expect(best(4)).toBe(43);
    expect(best(2)).toBeLessThan(best(5));
    expect(best(5)).toBeLessThan(45);
  });

  test("launched level, it falls for as long at any speed when there is no air", () => {
    const level = { ...INITIAL, angle: 0, air: false };
    expect(readingsOf({ ...level, speed: 2 }).time).toBeCloseTo(
      readingsOf({ ...level, speed: 5 }).time,
      9,
    );
  });

  test("the air costs the light ball centimetres, and the steel one millimetres", () => {
    const s = { ...INITIAL, angle: 42 };
    expect(readingsOf(s).short).toBeGreaterThan(0);
    expect(readingsOf(s).short).toBeLessThan(1);
    expect(readingsOf({ ...s, ball: "light" }).short).toBeGreaterThan(10);
    expect(readingsOf({ ...s, air: false }).short).toBe(0);
  });

  test("the parabola breaks for a fast ball, sooner for a light one", () => {
    const edge = (ball: "steel" | "light") => {
      const [first, second] = survey(LAUNCH_WALK, { ...INITIAL, ball }).stretches;
      expect([first!.holds, second!.holds]).toEqual([true, false]);
      return first!.to;
    };
    expect(edge("light")).toBeLessThan(edge("steel"));
    expect(judge(LAUNCH_WALK, INITIAL, 20).matters.map((e) => e.id)).toContain("drag");
  });
});
