import { describe, expect, test } from "bun:test";
import { tankWaves } from "@pa/physics";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { judge, survey } from "../src/app/simulations/_screen/walk";
import { happensOf, kindOf } from "../src/app/simulations/ripple-tank/happens";
import {
  acrossCurve,
  alongCurve,
  ALONG,
  bendingOf,
  betweenOf,
  corkAt,
  DEPTH,
  edgeOf,
  FREQUENCY,
  initialOf,
  INITIAL,
  isLoud,
  isQuiet,
  levelAt,
  LOOKS,
  OVER,
  readingsOf,
  SIDE,
  SLANT,
  TURN,
  tankOf,
  waveOf,
  WIDTH,
  type RippleState,
} from "../src/app/simulations/ripple-tank/model";
import { RIPPLE_PUZZLES } from "../src/app/simulations/ripple-tank/puzzles";
import { RIPPLE_TANK } from "../src/app/simulations/ripple-tank/sim";
import { RIPPLE_WALK } from "../src/app/simulations/ripple-tank/walk";

const sides = Array.from({ length: 111 }, (_, i) => Number((i * 0.1).toFixed(1)));

describe("the ripple tank's numbers", () => {
  test("it opens on waves 2.34 cm long at 23.4 cm/s, twice as high on the middle line", () => {
    const r = readingsOf(INITIAL);
    expect(r.wave.length * 100).toBeCloseTo(2.336, 3);
    expect(r.wave.speed * 100).toBeCloseTo(23.36, 2);
    expect(r.level).toBeCloseTo(2, 6);
    expect(r.waves).toBe(0);
    expect(r.quiet).toBe(6);
  });

  test("the quiet and loud places are where the ways differ by a half wave and by a whole one", () => {
    const quiet = sides.filter((side) => isQuiet({ ...INITIAL, side }));
    const loud = sides.filter((side) => isLoud({ ...INITIAL, side }));
    expect(quiet.length).toBeGreaterThan(3);
    expect(loud.length).toBeGreaterThan(3);
    for (const side of quiet) {
      expect(readingsOf({ ...INITIAL, side }).waves).toBeCloseTo(0.5, 0);
      expect(readingsOf({ ...INITIAL, side }).level).toBeLessThan(0.25);
    }
    expect(Math.min(...loud)).toBeGreaterThan(Math.max(...quiet));
    // With the motor off, or one dipper, there is nothing to find.
    expect(sides.some((side) => isQuiet({ ...INITIAL, side, on: false }))).toBe(false);
    expect(sides.some((side) => isQuiet({ ...INITIAL, side, source: "one" }))).toBe(false);
  });

  test("the quiet lines counted are the ones the water has", () => {
    // Along the line through both dippers, just outside them, no more can start.
    for (const [frequency, apart] of [
      [10, 6],
      [14, 5],
      [7, 8],
    ] as const) {
      const s = { ...INITIAL, frequency, apart };
      const { at } = tankWaves({ ...tankOf(s), fadeless: true });
      const out = new Float64Array(2);
      // Half round, far off, where each line has gone its own way.
      let turns = 0;
      let was = 0;
      const sizes = Array.from({ length: 1441 }, (_, i) => {
        const a = ((i / 1440) * 2 - 1) * (Math.PI / 2);
        at(-0.148 + 0.6 * Math.cos(a), 0.6 * Math.sin(a), out);
        return Math.hypot(out[0]!, out[1]!);
      });
      sizes.forEach((v, i) => {
        const next = sizes[i + 1] ?? Infinity;
        if (v < was && v <= next && v < 0.12 * Math.max(...sizes)) turns++;
        was = v;
      });
      expect(turns, `${frequency} Hz, ${apart} cm`).toBe(readingsOf(s).quiet!);
    }
  });

  test("with nothing in the way the cork is at 100%, wherever it is", () => {
    for (const source of ["bar", "one"] as const)
      for (const side of [-8, 0, 5])
        expect(readingsOf({ ...INITIAL, source, side }).level).toBeCloseTo(1, 9);
    expect(readingsOf({ ...INITIAL, on: false }).level).toBe(0);
  });

  test("a wall that faces the waves makes still places half a wave apart", () => {
    const s = { ...initialOf("bounce"), turn: 0, side: 0 };
    const curve = alongCurve(s).filter(([x]) => x > 8 && x < 25);
    const still = curve.filter(
      ([, v], i) => i > 0 && v < curve[i - 1]![1] && v <= (curve[i + 1]?.[1] ?? 0),
    );
    const apart = still.slice(1).map(([x], i) => x - still[i]![0]);
    expect(apart.length).toBeGreaterThan(8);
    const mean = apart.reduce((a, b) => a + b, 0) / apart.length;
    expect(mean).toBeCloseTo(waveOf(s).length * 50, 1);
  });

  test("a hollow wall's highest place is near half its radius, higher than three", () => {
    for (const radius of [14, 16, 20]) {
      const s = { ...initialOf("bounce"), wall: "hollow", turn: 0, side: 0, radius } as const;
      const best = alongCurve(s).reduce((a, b) => (b[1] > a[1] ? b : a));
      expect(best[1]).toBeGreaterThan(3);
      expect(Math.abs(26 - best[0] - radius / 2)).toBeLessThan(2.2);
    }
  });

  test("glass no shallower than the water changes nothing, and thinner water bends more", () => {
    const s = initialOf("bend");
    const same = bendingOf({ ...s, over: OVER.max, depth: 5 });
    expect(same.out).toBeCloseTo(same.in, 12);
    let last = Infinity;
    for (const over of [8, 5, 3, 1.5, 1]) {
      const { out } = bendingOf({ ...s, over });
      expect(out).toBeLessThan(last);
      last = out;
    }
  });

  test("the gaps never run together, and only a gap wider than a wave has a still line", () => {
    const s = { ...initialOf("spread"), gaps: 2, width: WIDTH.max, between: 3 } as const;
    expect(betweenOf(s)).toBe(9);
    const { thing } = tankOf(s);
    if (thing?.kind !== "barrier") throw new Error("no barrier");
    expect(thing.gaps[1]!.to).toBeLessThan(thing.gaps[0]!.from);
    expect(edgeOf({ ...s, width: 2 })).toBeUndefined();
    expect(edgeOf({ ...s, width: 4 })).toBeCloseTo(35.7, 1);
  });

  test("the angle of the still line is where the water behind a wide gap is stillest", () => {
    const s = { ...initialOf("spread"), width: 6, frequency: 14 };
    const angle = (edgeOf(s)! * Math.PI) / 180;
    const sizes = Array.from({ length: 140 }, (_, i) => {
      const a = (i / 140) * 0.7;
      return [a, levelAt(s, [-0.03 + 0.6 * Math.cos(a), 0.6 * Math.sin(a)])] as const;
    });
    const first = sizes.find(([, v], i) => i > 0 && v < sizes[i + 1]![1])!;
    expect(first[0]).toBeCloseTo(angle, 1);
  });

  test("every set-up the bench can make gives numbers", () => {
    for (const look of LOOKS)
      for (const frequency of [FREQUENCY.min, FREQUENCY.max])
        for (const depth of [DEPTH.min, DEPTH.max])
          for (const end of ["min", "max"] as const)
            for (const [along, side] of [
              [ALONG.min, SIDE.min],
              [ALONG.max, SIDE.max],
              // On the wall, and on the barrier.
              [26, 0],
              [15, 0],
            ] as const) {
              const s: RippleState = {
                ...initialOf(look),
                frequency,
                depth,
                turn: TURN[end],
                slant: SLANT[end],
                over: OVER[end],
                width: WIDTH[end],
                gaps: end === "min" ? 1 : 2,
                wall: end === "min" ? "hollow" : "bulging",
                along,
                side,
              };
              const r = readingsOf(s);
              expect(Number.isFinite(r.level), JSON.stringify(s)).toBe(true);
              expect(r.level).toBeLessThan(8);
              expect(JSON.stringify(happensOf(s))).not.toMatch(/NaN|undefined|Infinity|\{[a-z]/);
              expect(corkAt(s)[0]).toBeLessThan(0.18);
            }
  });
});

/** Works a printed sum out again. */
const work = (sum: string) =>
  Number(
    new Function(
      `const {tanh, asin, PI} = Math; return ${sum
        .replace(/√/g, "Math.sqrt")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/−/g, "-")}`,
    )(),
  );

test("every sum that is printed gives the number printed", () => {
  const looks: RippleState[] = LOOKS.flatMap((look) =>
    [5, 10, 17.5].flatMap((frequency) =>
      [3, 8].flatMap((depth) => {
        const s = { ...initialOf(look), frequency, depth, side: 3.7 };
        return [
          s,
          { ...s, gaps: 2 as const, width: 1.5 },
          { ...s, wall: "hollow" as const, over: 1, slant: 47 },
        ];
      }),
    ),
  );
  let checked = 0;
  for (const s of looks)
    for (const { worked } of happensOf(s).formulas) {
      // The last sum in the line: what stands before its answer, back to the equals sign before.
      const [sum, answer] = worked
        .replace(/, (so|which).*/, "")
        .split(" = ")
        .slice(-2) as [string, string];
      if (/^[a-z]$/.test(sum.trim())) continue;
      const printed = parseFloat(answer);
      const places = /\.(\d+)/.exec(answer)?.[1]?.length ?? 0;
      expect(Math.abs(work(sum) - printed), `${worked}`).toBeLessThanOrEqual(
        0.5 * 10 ** -places + 1e-9,
      );
      checked++;
    }
  expect(checked).toBeGreaterThan(200);
  // The speed worked out in full is the speed itself.
  const last = happensOf(INITIAL).formulas.at(-1)!.worked;
  expect(parseFloat(last.split(" = ").at(-1)!)).toBeCloseTo(waveOf(INITIAL).speed, 3);
});

test("what is said to happen is what does", () => {
  const meet = initialOf("meet");
  const at = (side: number) => kindOf({ ...meet, side });
  expect([at(0), at(2.8), at(4.5), at(9.6)]).toEqual([
    "two.loud",
    "two.between",
    "two.quiet",
    "two.loud",
  ]);
  const spread = initialOf("spread");
  expect(kindOf(spread)).toBe("beam");
  expect(kindOf({ ...spread, width: 2 })).toBe("ring");
  expect(kindOf({ ...spread, gaps: 2, along: 10 })).toBe("gaps");
  const bend = initialOf("bend");
  expect(kindOf(bend)).toBe("bend");
  expect(kindOf({ ...bend, slant: 0 })).toBe("straight");
  expect(kindOf({ ...bend, over: 8 })).toBe("level");
  expect(kindOf({ ...bend, on: false })).toBe("off");
});

test("the walk: long waves keep to √(gd), a ripple tank's do not, and both causes are named", () => {
  const { stretches } = survey(RIPPLE_WALK, INITIAL);
  expect(stretches.map((s) => s.holds)).toEqual([true, false]);
  expect(stretches[0]!.to).toBeGreaterThan(1);
  expect(stretches[0]!.to).toBeLessThan(2.5);
  const now = judge(RIPPLE_WALK, INITIAL, 10);
  expect(now.formula).toBeCloseTo(28.0, 1);
  expect(now.full).toBeCloseTo(23.4, 1);
  expect(now.effects.reduce((sum, e) => sum + e.size, 0)).toBeCloseTo(now.gap, 9);
  expect(now.matters.map((e) => e.id)).toEqual(["depth", "skin"]);
});

test("the hidden speed is found by measuring five waves, even read badly", () => {
  const [speed] = RIPPLE_PUZZLES;
  if (speed?.kind !== "hidden") throw new Error("the first puzzle hides the speed");
  expect(new Set(speed.secrets).size).toBe(speed.secrets.length);
  for (const secret of speed.secrets) {
    const s = speed.start(secret);
    const five = 5 * waveOf(s).length * 100;
    for (const slip of [-0.2, 0, 0.2])
      expect(isRight((s.frequency * (five + slip)) / 5, secret, speed.within)).toBe(true);
    // The school formula alone does not give it.
    expect(isRight(Math.sqrt(9.81 * s.depth * 1e-3) * 100, secret, speed.within)).toBe(false);
  }
});

test("a narrower gap does spread wider, as the guess says", () => {
  const guess = RIPPLE_PUZZLES[1]!;
  if (guess.kind !== "guess") throw new Error("no guess");
  const wide = (s: RippleState) => {
    const curve = acrossCurve(s);
    const most = Math.max(...curve.map(([, v]) => v));
    return curve.filter(([, v]) => v > most / 2).length;
  };
  expect(wide(guess.to)).toBeGreaterThan(1.5 * wide(guess.from));
});

test("each thing to find can be found, and a link opens on its own look", () => {
  const reach: Record<string, Partial<RippleState>> = {
    right: { turn: 45 },
    focus: { wall: "hollow", turn: 0, side: 0, along: 18.8 },
    slow: { over: 1 },
    turned: { over: 1.5, slant: 55 },
    straight: { slant: 0 },
    ring: { width: 1 },
    shadow: { width: 8 },
    quiet: { side: 4.5 },
    loud: { side: 9.6 },
    lines: { frequency: 18 },
  };
  const layers = {};
  for (const form of RIPPLE_TANK.forms!.all)
    for (const p of form.prompts) {
      const start = form.initial;
      if (p.id === "still" || p.id === "stripe") {
        const s: RippleState =
          p.id === "still"
            ? { ...start, turn: 0, side: 0 }
            : { ...start, gaps: 2, width: 1, along: 28 };
        const found = Array.from({ length: 200 }, (_, i) =>
          p.id === "still" ? { ...s, along: 8 + i * 0.1 } : { ...s, side: i * 0.05 },
        ).filter((x) => p.found(x, [start], layers));
        expect(found.length, p.id).toBeGreaterThan(3);
        continue;
      }
      const s: RippleState =
        p.id === "steady" ? { ...start, depth: 5 } : { ...start, ...reach[p.id] };
      const before = p.id === "steady" ? [start, { ...s, frequency: 5 }] : [start];
      expect(p.found(s, before, layers), p.id).toBe(true);
      expect(p.why(s, before)).not.toMatch(/NaN|undefined|\{/);
    }
  for (const look of LOOKS) {
    const s = { ...initialOf(look), frequency: 12.5 };
    const link = new URLSearchParams(RIPPLE_TANK.encode(s)).toString();
    expect(RIPPLE_TANK.decode(link, INITIAL)).toEqual(s);
  }
});
