import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  DISTANCE,
  EDGE,
  INITIAL,
  momentOf,
  readingsOf,
  roof,
  spanOf,
  SPEED,
  STAR,
  viewOf,
} from "../src/app/simulations/planets-and-orbits/model";
import { PLANETS_AND_ORBITS } from "../src/app/simulations/planets-and-orbits/sim";
import { ORBIT_WALK } from "../src/app/simulations/planets-and-orbits/walk";

const run = PLANETS_AND_ORBITS.run!;
const setups = [STAR.min, 1, STAR.max].flatMap((star) =>
  [DISTANCE.min, 1, DISTANCE.max].flatMap((distance) =>
    [SPEED.min, 29.8, 40, 42.1, 42.2, SPEED.max].map((speed) => ({ star, distance, speed })),
  ),
);

describe("the planet and its star's numbers", () => {
  test("the Earth's own set-up: 29.8 km/s at 1 AU is a circle and a year", () => {
    const r = readingsOf({ star: 1, distance: 1, speed: 29.8 });
    expect(r.eccentricity).toBeLessThan(0.002);
    expect(r.year).toBeCloseTo(1, 2);
    expect(r.escape / r.circle).toBeCloseTo(Math.SQRT2, 12);
  });

  test("the slowest start still misses the star, whatever is chosen", () => {
    // The Sun is 0.00465 AU across its radius; a star of two Suns is under twice that.
    for (const s of setups) expect(readingsOf(s).nearest).toBeGreaterThan(0.01);
  });

  test("a path is drawn whole, or up to the edge, and every graph holds what happens on it", () => {
    for (const s of setups) {
      const view = viewOf(s);
      const r = readingsOf(s);
      const name = JSON.stringify(s);
      if (r.furthest <= EDGE) {
        expect(view.leaves, name).toBe(Infinity);
        expect(view.reach, name).toBeGreaterThanOrEqual(r.furthest);
      } else expect(momentOf(s, view.leaves).distance, name).toBeCloseTo(EDGE, 6);
      const span = spanOf(s);
      expect(Number.isFinite(span) && span > 0, name).toBe(true);
      expect(run.ends!.said(s)).not.toMatch(/NaN|undefined|Infinity/);
      const until = Math.min(span, view.leaves);
      for (const track of run.tracks) {
        const [lo, hi] = track.range(s);
        expect(lo).toBeLessThan(hi);
        for (let i = 0; i <= 200; i++)
          for (const line of track.lines) {
            const v = line.at(s, (until * i) / 200);
            expect(v >= lo - 1e-6 && v <= hi + 1e-6, `${track.id} ${v} ${name}`).toBe(true);
          }
        if (view.leaves < Infinity)
          expect(track.lines[0].at(s, view.leaves + 0.01), name).toBeNaN();
      }
    }
  });

  test("its energy stays the same all the way", () => {
    const { total } = momentOf(INITIAL, 0);
    for (const t of [0.1, 0.33, 0.6, 5]) expect(momentOf(INITIAL, t).total).toBeCloseTo(total, 6);
  });

  test("Kepler's law is a day out for a planet of about six Jupiters", () => {
    const [near, far] = survey(ORBIT_WALK, INITIAL).stretches;
    expect([near!.holds, far!.holds]).toEqual([true, false]);
    expect(near!.to).toBeGreaterThan(5);
    expect(near!.to).toBeLessThan(6.5);
    const heavy = judge(ORBIT_WALK, INITIAL, 100);
    expect(heavy.matters.map((e) => e.id)).toEqual(["pair"]);
    expect(heavy.safe.map((e) => e.id)).toEqual(["einstein"]);
  });

  test("an axis ends on a round number at or above what it holds", () => {
    expect([0.9, 1.2, 2.3, 47, 7.1, 9].map(roof)).toEqual([1, 1.5, 3, 50, 8, 10]);
  });
});
