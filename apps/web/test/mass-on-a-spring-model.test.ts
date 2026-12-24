import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import { happensOf, SPRING_CASES } from "../src/app/simulations/mass-on-a-spring/cases";
import {
  BRAKES,
  fitted,
  gOf,
  INITIAL,
  JOINS,
  LOAD,
  mostOf,
  motionOf,
  PLACES,
  PULL,
  readingsOf,
  roof,
  STIFFNESSES,
} from "../src/app/simulations/mass-on-a-spring/model";
import { SPRING_PUZZLES } from "../src/app/simulations/mass-on-a-spring/puzzles";
import { MASS_ON_A_SPRING } from "../src/app/simulations/mass-on-a-spring/sim";
import { SPRING_WALK } from "../src/app/simulations/mass-on-a-spring/walk";

const run = MASS_ON_A_SPRING.run!;
const setups = [LOAD.min, 200, LOAD.max].flatMap((load) =>
  STIFFNESSES.flatMap((stiffness) =>
    [PULL.min, PULL.max].flatMap((pull) =>
      PLACES.flatMap((place) =>
        JOINS.flatMap((join) =>
          BRAKES.map((brake) => fitted({ ...INITIAL, load, stiffness, pull, place, join, brake })),
        ),
      ),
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
      // The springs, 12 cm each, their stretch, the pull, and 8.6 cm of hanger under a hook 55.2 cm
      // above the stand's foot.
      expect((s.join === "series" ? 24 : 12) + r.stretch + s.pull + 8.6).toBeLessThan(55.2);
      for (const track of run.tracks) {
        const [lo, hi] = track.range(s);
        // Every moment is looked at, and only those off the paper are kept to be reported.
        const off: number[] = [];
        for (let t = 0; t <= (run.span as number); t += 0.037)
          for (const line of track.lines) {
            const v = line.at(s, t);
            if (!(v >= lo - 1e-9 && v <= hi + 1e-9)) off.push(t);
          }
        if (off.length) throw new Error(`${track.id} ${JSON.stringify(s)} at ${off[0]} s`);
      }
    }
  });

  test("it starts held at the pull, still, with none of its energy moving, high up or lost", () => {
    const now = motionOf(INITIAL, 0);
    expect(now.x).toBeCloseTo(-INITIAL.pull, 12);
    expect(now.v).toBeCloseTo(0, 12);
    expect(now.moving + now.height + now.heat).toBeCloseTo(0, 9);
    expect(now.spring).toBeCloseTo(now.total, 9);
  });

  test("the formula breaks for a heavy spring, and the third-of-its-mass rule is why", () => {
    const [light, heavy] = survey(SPRING_WALK, INITIAL).stretches;
    expect([light!.holds, heavy!.holds]).toEqual([true, false]);
    expect(light!.to).toBeGreaterThan(10);
    expect(light!.to).toBeLessThan(25);
    expect(judge(SPRING_WALK, INITIAL, 60).matters.map((e) => e.id)).toEqual(["mass"]);
  });

  test("end to end two springs are half as stiff, side by side twice; a brake hardly changes the time", () => {
    const [one, series, parallel] = JOINS.map((join) => readingsOf({ ...INITIAL, join }));
    expect([one!.joint, series!.joint, parallel!.joint]).toEqual([25, 12.5, 50]);
    expect(series!.light / one!.light).toBeCloseTo(Math.SQRT2, 9);
    expect(parallel!.light / one!.light).toBeCloseTo(Math.SQRT1_2, 9);
    const near = readingsOf({ ...INITIAL, brake: "near" });
    expect(near.half).toBeLessThan(0.5);
    expect(near.period / one!.period).toBeLessThan(1.02);
  });

  test("a load too long for the bench is lightened as little as it can be, and never made heavier", () => {
    const soft = { ...INITIAL, stiffness: 15, load: 400 };
    expect(fitted(soft)).toBe(soft);
    expect(fitted({ ...soft, join: "series" }).load).toBe(100);
    expect(fitted({ ...soft, join: "series", place: "moon" }).load).toBe(400);
    expect(mostOf({ ...soft, load: 50, join: "series" })).toBe(100);
    expect(fitted({ ...soft, load: 50, join: "series" }).load).toBe(50);
  });

  test("every sum printed gives the number printed", () => {
    const value = (text: string) => {
      const sum = text
        .replaceAll("×", "*")
        .replaceAll("÷", "/")
        .replaceAll("²", "**2")
        .replaceAll("½", "0.5")
        .replace(/2π√\((.*?)\)/, "2*Math.PI*Math.sqrt($1)");
      return new Function(`return ${sum}`)() as number;
    };
    let sums = 0;
    for (const s of setups)
      for (const { worked } of happensOf(s).formulas) {
        const [, sum, said] = /^\S+ = (.+) = ([\d.]+) /.exec(worked)!;
        const places = said!.split(".")[1]?.length ?? 0;
        expect(Math.abs(value(sum!) - Number(said)), worked).toBeLessThanOrEqual(
          0.5 * 10 ** -places + 1e-9,
        );
        sums++;
      }
    expect(sums).toBeGreaterThan(1000);
    for (const o of SPRING_CASES.options) expect(SPRING_CASES.now(o.set(INITIAL))).toBe(o.id);
  });

  test("each puzzle can be worked out by its own last hint, from what the bench shows", () => {
    for (const p of SPRING_PUZZLES) {
      if (p.kind !== "hidden") throw new Error("both are hidden");
      for (const secret of p.secrets) {
        const s = p.start(secret);
        const r = readingsOf(s);
        // Timed over ten bounces by hand, two tenths of a second out; the rule read 1 mm out.
        const T = r.period + 0.02;
        const heavy = { ...s, load: mostOf(s) };
        const said =
          p.id === "can"
            ? ((s.stiffness * r.period ** 2) / 39.5) * 1000 - 7
            : (s.stiffness * (readingsOf(heavy).stretch + 0.1)) / 100 / (heavy.load / 1000 + 0.01);
        expect(Math.abs(said - secret), `${p.id} ${secret}`).toBeLessThanOrEqual(p.within);
        if (p.id === "can" && secret < 200)
          expect(Math.abs(((s.stiffness * T ** 2) / 39.5) * 1000 - 7 - secret)).toBeLessThan(20);
      }
    }
    expect(
      gOf(SPRING_PUZZLES[1]!.kind === "hidden" ? SPRING_PUZZLES[1]!.start(3.7) : INITIAL),
    ).toBe(3.7);
  });

  test("an axis ends on 1, 2 or 5 times a power of ten", () => {
    expect([0.3, 1, 11, 24, 51, 200].map(roof)).toEqual([0.5, 1, 20, 50, 100, 200]);
  });
});
