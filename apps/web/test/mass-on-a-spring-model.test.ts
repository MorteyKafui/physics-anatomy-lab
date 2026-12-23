import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  INITIAL,
  LOAD,
  motionOf,
  PLACES,
  PULL,
  readingsOf,
  roof,
  STIFFNESSES,
} from "../src/app/simulations/mass-on-a-spring/model";
import { MASS_ON_A_SPRING } from "../src/app/simulations/mass-on-a-spring/sim";
import { SPRING_WALK } from "../src/app/simulations/mass-on-a-spring/walk";

const run = MASS_ON_A_SPRING.run!;
const setups = [LOAD.min, 200, LOAD.max].flatMap((load) =>
  STIFFNESSES.flatMap((stiffness) =>
    [PULL.min, PULL.max].flatMap((pull) =>
      PLACES.map((place) => ({ load, stiffness, pull, place })),
    ),
  ),
);

describe("mass on a spring's numbers", () => {
  test("100 g on 25 N/m: the formula says 0.397 s, and the spring's own mass makes it 0.411", () => {
    const r = readingsOf(INITIAL);
    expect(r.light).toBeCloseTo(0.397, 3);
    expect(r.period).toBeCloseTo(0.411, 3);
    expect(r.stretch).toBeCloseTo((0.11 * 9.80665 * 100) / 25, 9);
  });

  test("gravity moves where it hangs and leaves its time alone", () => {
    const moon = readingsOf({ ...INITIAL, place: "moon" });
    expect(moon.period).toBe(readingsOf(INITIAL).period);
    expect(moon.stretch).toBeLessThan(readingsOf(INITIAL).stretch / 5);
  });

  test("whatever is chosen, it stays on the bench and on every graph's paper", () => {
    for (const s of setups) {
      const r = readingsOf(s);
      // Spring 12 cm, stretch, pull, and 8 cm of hanger under a hook 55 cm above the base.
      expect(12 + r.stretch + s.pull + 9).toBeLessThan(55);
      for (const track of run.tracks) {
        const [lo, hi] = track.range(s);
        for (let t = 0; t <= (run.span as number); t += 0.013)
          for (const line of track.lines) {
            const v = line.at(s, t);
            expect(v >= lo - 1e-9 && v <= hi + 1e-9, `${track.id} ${JSON.stringify(s)}`).toBe(true);
          }
      }
    }
  });

  test("it starts held at the pull, still, with all its energy stored", () => {
    const now = motionOf(INITIAL, 0);
    expect(now.x).toBeCloseTo(-INITIAL.pull, 12);
    expect(now.v).toBeCloseTo(0, 12);
    expect(now.stored).toBeCloseTo(readingsOf(INITIAL).energy, 9);
  });

  test("the formula breaks for a heavy spring, and the third-of-its-mass rule is why", () => {
    const [light, heavy] = survey(SPRING_WALK, INITIAL).stretches;
    expect([light!.holds, heavy!.holds]).toEqual([true, false]);
    expect(light!.to).toBeGreaterThan(10);
    expect(light!.to).toBeLessThan(25);
    expect(judge(SPRING_WALK, INITIAL, 60).matters.map((e) => e.id)).toEqual(["mass"]);
  });

  test("an axis ends on 1, 2 or 5 times a power of ten", () => {
    expect([0.3, 1, 11, 24, 51, 200].map(roof)).toEqual([0.5, 1, 20, 50, 100, 200]);
  });
});
