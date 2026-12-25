import { describe, expect, test } from "bun:test";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  happensOf,
  keepsStill,
  PLANET_CASES,
  PLANETS,
  SATELLITE_CASES,
  SATELLITES,
  withSpeed,
} from "../src/app/simulations/planets-and-orbits/cases";
import {
  DAY,
  DISTANCE,
  FAST,
  fateOf,
  GROUND,
  INITIAL,
  INITIAL_EARTH,
  momentOf,
  OUT,
  overAt,
  readingsOf,
  roof,
  scaleOf,
  spanOf,
  SPEED,
  STAR,
  surfaceOf,
  viewOf,
  type OrbitState,
} from "../src/app/simulations/planets-and-orbits/model";
import { ORBIT_PUZZLES } from "../src/app/simulations/planets-and-orbits/puzzles";
import { PLANETS_AND_ORBITS } from "../src/app/simulations/planets-and-orbits/sim";
import { ORBIT_WALK, SATELLITE_WALK } from "../src/app/simulations/planets-and-orbits/walk";

const planets: OrbitState[] = [STAR.min, 1, STAR.max].flatMap((star) =>
  [DISTANCE.min, 1, DISTANCE.max].flatMap((distance) =>
    [SPEED.min, 5, 15, 29.8, 40, 42.1, 42.2, SPEED.max].map((speed) => ({
      ...INITIAL,
      star,
      distance,
      speed,
    })),
  ),
);
const satellites: OrbitState[] = [OUT.min, 6.8, 20, 42.2, OUT.max].flatMap((out) =>
  [FAST.min, 1, 2.5, 3.07, 4.2, 7.66, 10.9, FAST.max].map((fast) => ({
    ...INITIAL_EARTH,
    out,
    fast,
  })),
);
const setups = [...planets, ...satellites];
/** Gravity turned off early, half-way and late in each. */
const cuts = setups.flatMap((s) =>
  [0, 0.2, 0.5, 0.9].map((share) => ({
    ...s,
    cut:
      share * Math.min(viewOf(s).leaves, (viewOf(s).orbit.period ?? Infinity) / scaleOf(s).seconds),
  })),
);
const runOf = (s: OrbitState) => PLANETS_AND_ORBITS.forms!.of(s).run!;

describe("the planet and its star's numbers", () => {
  test("the Earth's own set-up: 29.8 km/s at 1 AU is a circle and a year", () => {
    const r = readingsOf({ ...INITIAL, speed: 29.8 });
    expect(r.eccentricity).toBeLessThan(0.002);
    expect(r.turn).toBeCloseTo(1, 2);
    expect(r.escape / r.circle).toBeCloseTo(Math.SQRT2, 12);
  });

  test("the real planets and satellites take as long as the real ones do", () => {
    // Days once round, from NASA's planetary fact sheets.
    for (const [id, days] of [
      ["venus", 224.701],
      ["earth", 365.256],
      ["mars", 686.98],
    ] as const) {
      const r = readingsOf({ ...INITIAL, ...PLANETS[id] });
      expect(Math.abs(r.turn! - days / 365.25), id).toBeLessThan(0.01);
    }
    const hours = (id: keyof typeof SATELLITES) =>
      readingsOf({ ...INITIAL_EARTH, ...SATELLITES[id] }).turn!;
    expect(hours("station") * 60).toBeCloseTo(93, 0);
    // Twice while the Earth turns once.
    expect(DAY / hours("gps")).toBeCloseTo(2, 2);
    expect(DAY / hours("still")).toBeCloseTo(1, 2);
    expect(keepsStill({ ...INITIAL_EARTH, ...SATELLITES.still })).toBe(true);
    expect(keepsStill({ ...INITIAL_EARTH, ...SATELLITES.gps })).toBe(false);
  });

  test("every path goes round, gets away or falls in, and the run ends where it does", () => {
    const fates = new Set<string>();
    for (const s of setups) {
      const name = JSON.stringify(s);
      const { leaves, reach } = viewOf(s);
      const r = readingsOf(s);
      const { edge } = scaleOf(s);
      fates.add(`${s.round} ${fateOf(s)}`);
      if (fateOf(s) === "in") {
        expect(momentOf(s, leaves).distance, name).toBeCloseTo(surfaceOf(s), 6);
        expect(r.turn, name).toBeUndefined();
      } else {
        expect(r.nearest, name).toBeGreaterThan(surfaceOf(s));
        if (r.furthest <= edge) {
          expect(leaves, name).toBe(Infinity);
          expect(reach, name).toBeGreaterThanOrEqual(r.furthest);
        } else expect(momentOf(s, leaves).distance, name).toBeCloseTo(edge, 5);
      }
      if (s.round === "earth") expect(reach).toBeGreaterThan(GROUND * 1.5);
    }
    expect([...fates].sort()).toEqual([
      "earth away",
      "earth in",
      "earth round",
      "star away",
      "star in",
      "star round",
    ]);
  });

  test("every graph holds what happens on it, with gravity on or off", () => {
    for (const s of [...setups, ...cuts]) {
      const name = JSON.stringify(s);
      const run = runOf(s);
      const over = overAt(s);
      const span = spanOf(s);
      expect(Number.isFinite(span) && span > 0, name).toBe(true);
      expect(run.ends!.said(s)).not.toMatch(/NaN|undefined|Infinity|\{/);
      const until = Math.min(over, s.cut === undefined ? span : Infinity);
      for (const track of run.tracks) {
        const [lo, hi] = track.range(s);
        expect(lo).toBeLessThan(hi);
        expect(track.label(s)).not.toMatch(/NaN|undefined|Infinity|\{/);
        for (let i = 0; i <= 100; i++)
          for (const line of track.lines) {
            const v = line.at(s, (until * i) / 100);
            expect(v >= lo - 1e-6 && v <= hi + 1e-6, `${track.id} ${v} ${name}`).toBe(true);
          }
        if (over < Infinity) expect(track.lines[0].at(s, over + 0.01), name).toBeNaN();
      }
    }
    // Hundreds of orbits: some seconds of work, and more on a busy machine.
  }, 30_000);

  test("its energy stays the same all the way, and with gravity off so does its speed", () => {
    const { total } = momentOf(INITIAL, 0);
    for (const at of [0.1, 0.33, 0.6, 5]) expect(momentOf(INITIAL, at).total).toBeCloseTo(total, 6);
    const off = { ...INITIAL, cut: 0.2 };
    const [a, b, c] = [0.2, 0.4, 0.6].map((at) => momentOf(off, at));
    expect(b!.speed).toBeCloseTo(a!.speed, 9);
    expect(c!.speed).toBeCloseTo(a!.speed, 9);
    // Before then nothing is different.
    expect(momentOf(off, 0.1)).toEqual(momentOf(INITIAL, 0.1));
    expect(fateOf(off)).toBe("straight");
    // Turned off once it is all over, it changes nothing.
    const fallen = { ...INITIAL, speed: 1 };
    expect(fateOf({ ...fallen, cut: overAt(fallen) })).toBe("in");
  });

  test("an axis ends on a round number at or above what it holds", () => {
    expect([0.9, 1.2, 2.3, 47, 7.1, 9].map(roof)).toEqual([1, 1.5, 3, 50, 8, 10]);
  });
});

/** Works a printed sum out again: "6.6743×10⁻¹¹ × (1.5×10¹¹)² ÷ 2" as a number. */
function work(sum: string): number {
  const digits = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const plain = sum
    .replace(/×10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, minus: string, to: string) => {
      const n = [...to].map((d) => digits.indexOf(d)).join("");
      return `e${minus ? "-" : ""}${n}`;
    })
    .replace(/²/g, "**2")
    .replace(/³/g, "**3")
    .replace(/√/g, "Math.sqrt")
    .replace(/π/g, "*Math.PI")
    .replace(/×/g, "*")
    .replace(/÷/g, "/");
  return Number(new Function(`return ${plain}`)());
}

describe("what happens", () => {
  const named = [
    ...PLANET_CASES.options.map((o) => o.set(INITIAL)),
    ...SATELLITE_CASES.options.map((o) => o.set(INITIAL_EARTH)),
  ];
  test("every printed sum comes to what is printed after it, and to the readings", () => {
    let sums = 0;
    for (const s of [...setups, ...cuts, ...named]) {
      const h = happensOf(s);
      expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity|\{[a-z]|or\./);
      for (const f of h.formulas) {
        const [, sum, answer] = f.worked.split(" = ") as [string, string, string];
        const said = work(answer.split(" ")[0]!);
        const places = /^[\d.]+/.exec(answer)![0].split(".")[1]?.length ?? 0;
        const size = answer.includes("×") ? 10 ** Math.floor(Math.log10(said)) : 1;
        expect(Math.abs(work(sum) - said), f.worked).toBeLessThanOrEqual(
          (0.5000001 / 10 ** places) * size,
        );
        sums++;
        const r = readingsOf(s);
        const near = (v: number) =>
          expect(Math.abs(v - said), `${f.worked} is ${v}`).toBeLessThan(
            0.52 / 10 ** places + v * 1e-4,
          );
        if (f.formula.startsWith("v = √(G")) near(r.circle);
        if (f.formula.startsWith("v = √(2")) near(r.escape);
        if (f.formula.startsWith("T²")) near(r.turn!);
      }
    }
    expect(sums).toBeGreaterThan(500);
  });

  test("each named path does what its name says", () => {
    const fates = (cases: typeof PLANET_CASES, from: OrbitState) =>
      Object.fromEntries(cases.options.map((o) => [o.id, fateOf(o.set(from))]));
    for (const from of planets)
      expect(fates(PLANET_CASES, from), JSON.stringify(from)).toMatchObject({
        circle: "round",
        ellipse: "round",
        leaving: "away",
        in: "in",
      });
    for (const from of satellites)
      expect(fates(SATELLITE_CASES, from), JSON.stringify(from)).toMatchObject({
        station: "round",
        still: "round",
        lands: "in",
        ellipse: "round",
        leaving: "away",
      });
    expect(withSpeed(INITIAL_EARTH, 3.456).fast).toBe(3.46);
  });
});

describe("where the model breaks", () => {
  test("Kepler's law is a day out for a planet of about six Jupiters", () => {
    const [near, far] = survey(ORBIT_WALK, INITIAL).stretches;
    expect([near!.holds, far!.holds]).toEqual([true, false]);
    expect(near!.to).toBeGreaterThan(5);
    expect(near!.to).toBeLessThan(6.5);
    const heavy = judge(ORBIT_WALK, INITIAL, 100);
    expect(heavy.matters.map((e) => e.id)).toEqual(["pair"]);
    expect(heavy.safe.map((e) => e.id)).toEqual(["einstein"]);
  });

  test("and a minute out for something as heavy as a Moon or two, wherever it is put", () => {
    for (const out of [OUT.min, 20, 42.2, OUT.max]) {
      const [near, far] = survey(SATELLITE_WALK, { ...INITIAL_EARTH, out }).stretches;
      expect([near!.holds, far!.holds]).toEqual([true, false]);
      expect(near!.to).toBeGreaterThan(0.05);
      expect(near!.to).toBeLessThan(2);
    }
  });
});

describe("the puzzles", () => {
  test("a careful reading of the graph weighs the star", () => {
    const [star] = ORBIT_PUZZLES;
    if (star?.kind !== "hidden") throw new Error("the first is the hidden star");
    for (const secret of star.secrets) {
      const s = star.start(secret);
      const r = readingsOf(s);
      // Read to a hundredth of an AU and of a year.
      const read = (v: number) => Number(v.toFixed(2));
      const a = (read(r.nearest) + read(r.furthest)) / 2;
      const mass = Number((a ** 3 / read(r.turn!) ** 2).toFixed(1));
      expect(isRight(mass, secret, star.within), `${mass} for ${secret}`).toBe(true);
      expect(s.veiled).toBe(true);
    }
  });

  test("the higher satellite takes about 12 hours, 8 times as long", () => {
    const higher = ORBIT_PUZZLES[1];
    if (higher?.kind !== "guess") throw new Error("the second is a guess");
    const [from, to] = [readingsOf(higher.from), readingsOf(higher.to)];
    expect(to.furthest / from.furthest).toBeCloseTo(3.9, 1);
    expect(to.turn!).toBeCloseTo(12, 1);
    expect(to.turn! / from.turn!).toBeGreaterThan(7.5);
    expect(to.turn! / from.turn!).toBeLessThan(8.5);
    expect(to.circle / from.circle).toBeCloseTo(0.5, 1);
  });
});
