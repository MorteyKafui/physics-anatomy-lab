import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import { aimOf, happensOf, LAUNCH_CASES } from "../src/app/simulations/projectile-launcher/cases";
import {
  ANGLE,
  BALL_IDS,
  BALLS,
  endOf,
  fastestOf,
  fitted,
  furthestOf,
  HEIGHT,
  INITIAL,
  inTray,
  metOf,
  PLACES,
  readingsOf,
  sharesOf,
  SPANS,
  SPEED,
  TARGETS,
  targetOf,
} from "../src/app/simulations/projectile-launcher/model";
import { LAUNCH_PUZZLES } from "../src/app/simulations/projectile-launcher/puzzles";
import { PROJECTILE_LAUNCHER } from "../src/app/simulations/projectile-launcher/sim";
import { LAUNCH_WALK } from "../src/app/simulations/projectile-launcher/walk";

const run = PROJECTILE_LAUNCHER.run!;
const setups = [ANGLE.min, 30, 45, ANGLE.max].flatMap((angle) =>
  [SPEED.min, SPEED.max].flatMap((speed) =>
    [HEIGHT.min, HEIGHT.max].flatMap((height) =>
      BALL_IDS.flatMap((ball) =>
        [true, false].flatMap((air) =>
          PLACES.map((place) => fitted({ ...INITIAL, angle, speed, height, ball, air, place })),
        ),
      ),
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
      expect(r.range).toBeLessThan(3.15);
      expect(r.top).toBeLessThan(1.7);
      expect(r.time).toBeLessThan(SPANS[s.place]);
      for (const track of run.tracks) {
        const [lo, hi] = track.range(s);
        for (let t = 0; t <= r.time; t += 0.023)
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

  test("on the Moon it is slowed to stay on the bench, and no more than it must be", () => {
    expect(fastestOf(INITIAL)).toBe(5);
    for (const place of ["moon", "mars"] as const) {
      const s = { ...INITIAL, place, air: false };
      const most = fastestOf(s);
      expect(most).toBeLessThan(5);
      const best = (speed: number) => furthestOf({ ...s, speed })[1];
      const top = (speed: number) => readingsOf({ ...s, speed, angle: ANGLE.max }).top;
      expect(best(most)).toBeLessThanOrEqual(3.1);
      expect(best(most + 0.1) > 3.1 || top(most + 0.1) > 1.69).toBe(true);
      expect(fitted({ ...s, speed: 5 }).speed).toBe(most);
      expect(fitted({ ...s, speed: 1 }).speed).toBe(1);
    }
  });

  test("aimed straight at it, the ball hits the target that drops at any speed that gets there, anywhere", () => {
    for (const place of PLACES)
      for (const speed of [2, 2.2, 3, 4, 5]) {
        const s = fitted({ ...INITIAL, place, speed, angle: 32, target: "drop" as const });
        const far = metOf({ ...s, target: "none" });
        expect(far).toBeNull();
        const reaches = readingsOf(s).range > 1.25;
        if (reaches) {
          expect(metOf(s), `${place} ${s.speed}`).not.toBeNull();
          expect(endOf(s)).toBeLessThan(readingsOf(s).time);
        }
      }
    expect(metOf({ ...INITIAL, angle: 32, target: "still" })).toBeNull();
    // Hanging still, it takes a fast ball, aimed over it.
    const over = (speed: number) =>
      Array.from({ length: 80 }, (_, angle) => angle).filter((angle) =>
        metOf({ ...INITIAL, angle, speed, target: "still" }),
      );
    expect(over(4)).toEqual([]);
    expect(over(5).length).toBeGreaterThan(0);
    expect(Math.min(...over(5))).toBeGreaterThan(36);
    expect(TARGETS.map((target) => targetOf({ ...INITIAL, target })?.(0) ?? 0)).toEqual([
      0,
      expect.closeTo(0.9, 12),
      expect.closeTo(0.9, 12),
    ]);
  });

  test("only its weight and the air act on it, and the weight is smaller on the Moon", () => {
    const now = { t: 0.1, x: 0.3, y: 0.4, vx: 3, vy: 1 };
    const steel = sharesOf(INITIAL, now);
    expect(steel.weight).toBeCloseTo(1, 12);
    expect(Math.abs(steel.drag.x)).toBeLessThan(0.01);
    const light = sharesOf({ ...INITIAL, ball: "light" }, now);
    expect(light.drag.x).toBeLessThan(-0.08);
    expect(sharesOf({ ...INITIAL, place: "moon" }, now).weight).toBeCloseTo(1.62 / 9.80665, 9);
  });

  test("every sum printed gives the number printed", () => {
    let sums = 0;
    const each = [0, 1, 20, 45, 60, 80].flatMap((angle) =>
      PLACES.flatMap((place) =>
        [1, 3.3, 5].flatMap((speed) =>
          [15, 45].map((height) => fitted({ ...INITIAL, angle, place, speed, height })),
        ),
      ),
    );
    for (const s of each) {
      for (const { worked } of happensOf(s).formulas) {
        const [, sum, said] = /^\S+ = (.+) = ([\d.]+) /.exec(worked)!;
        const code = sum!
          .replace(/(sin|cos) (\d+)°/g, "Math.$1($2*Math.PI/180)")
          .replaceAll("×", "*")
          .replaceAll("÷", "/")
          .replaceAll("²", "**2")
          .replaceAll("√(", "Math.sqrt(");
        const value = new Function(`return ${code}`)() as number;
        const places = said!.split(".")[1]?.length ?? 0;
        // A zero at the end is not printed, so it may be good to one place more.
        expect(Math.abs(value - Number(said)), worked).toBeLessThanOrEqual(
          0.5 * 10 ** -Math.min(places, 3) + 1e-9,
        );
        sums++;
      }
      // The formula has no air, and the ball does: they are close for steel.
      expect(readingsOf(s).short).toBeLessThan(3);
    }
    expect(sums).toBeGreaterThan(400);
    for (const o of LAUNCH_CASES.options) expect(aimOf(o.set(INITIAL))).toBe(o.id as never);
  });

  test("the tray is hit by its last hint, and by other ways too", () => {
    const [tray] = LAUNCH_PUZZLES;
    if (tray?.kind !== "aim") throw new Error("the first is the tray");
    for (const cm of tray.secrets) {
      const s = tray.start(cm);
      const speed = Math.round(cm / 10 / 0.303) / 10;
      expect(inTray({ ...s, angle: 0, speed })).toBe(true);
      const others = [1.5, 2, 2.5, 3, 3.5].flatMap((v) =>
        Array.from({ length: 70 }, (_, i) => i + 10).filter((angle) =>
          inTray({ ...s, angle, speed: v }),
        ),
      );
      expect(others.length, String(cm)).toBeGreaterThan(0);
    }
    expect(tray.missed(tray.start(100))).toMatch(/^It landed \d+ cm too far\.$/);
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
