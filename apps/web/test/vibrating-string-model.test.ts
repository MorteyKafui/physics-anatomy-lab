import { describe, expect, test } from "bun:test";
import { loadFromNote } from "@pa/physics";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import {
  drivenIn,
  FORK_CASES,
  happensOf,
  inLoops,
  VIBRATOR_CASES,
} from "../src/app/simulations/vibrating-string/cases";
import {
  answer,
  answerCurve,
  driveOf,
  FORKS,
  HERTZ,
  INITIAL,
  INITIAL_VIBRATOR,
  LENGTH,
  LOAD,
  LOOPS,
  mixtureOf,
  muOf,
  readingsOf,
  WIRES,
  type StringState,
} from "../src/app/simulations/vibrating-string/model";
import { STRING_PUZZLES } from "../src/app/simulations/vibrating-string/puzzles";

const benches: StringState[] = WIRES.flatMap((w) =>
  [LOAD.min, 1, 2.5, LOAD.max].flatMap((load) =>
    [LENGTH.min, 33.3, 60, LENGTH.max].map((length) => ({ ...INITIAL, wire: w.id, load, length })),
  ),
);
const setups: StringState[] = benches.flatMap((s) => [
  ...FORKS.map((fork) => ({ ...s, fork })),
  ...[HERTZ.min, 166.4, 333.3, 987.6, HERTZ.max].map((hertz) => ({
    ...s,
    shaker: "vibrator" as const,
    hertz,
  })),
  { ...s, shaker: "vibrator" as const, on: false },
]);

describe("the vibrator", () => {
  test("the wire answers at whole-number multiples of its lowest note, and hardly between them", () => {
    const { f1 } = readingsOf(INITIAL_VIBRATOR);
    for (let n = 1; n <= 8; n++) {
      const s = { ...INITIAL_VIBRATOR, hertz: Math.round(n * f1 * 10) / 10 };
      expect(readingsOf(s).resonance).toBe(n);
      expect(answer(s)).toBeGreaterThan(0.95);
      expect(answer({ ...s, hertz: s.hertz + f1 / 2 })).toBeLessThan(0.06);
      expect(readingsOf({ ...s, hertz: s.hertz + f1 / 2 }).resonance).toBe(0);
    }
    expect(readingsOf(INITIAL_VIBRATOR).resonance).toBe(0);
  });

  test("its graph has a peak for each number of loops, as tall as the wire's own answer", () => {
    const curve = answerCurve(INITIAL_VIBRATOR);
    const { f1 } = readingsOf(INITIAL_VIBRATOR);
    const peaks = curve.filter(
      ([, v], i) => v > 0.9 && v >= (curve[i - 1]?.[1] ?? 0) && v > (curve[i + 1]?.[1] ?? 0),
    );
    expect(peaks.length).toBe(Math.floor(HERTZ.max / f1));
    peaks.forEach(([f], i) => expect(Math.abs(f / ((i + 1) * f1) - 1)).toBeLessThan(0.002));
  });

  test("the fork's set-up is as it was: the same four loops answer it", () => {
    expect(LOOPS.fork).toBe(4);
    expect(driveOf({ ...INITIAL, hertz: 999 })).toBe(256);
    expect(driveOf({ ...INITIAL_VIBRATOR, fork: 512 })).toBe(100);
  });
});

/** Works a printed sum out again. */
const work = (sum: string) =>
  Number(
    new Function(
      `return ${sum.replace(/√/g, "Math.sqrt").replace(/×/g, "*").replace(/÷/g, "/")}`,
    )(),
  );

describe("what happens, and the loops by number", () => {
  test("every printed sum comes to what is printed after it, and to the readings", () => {
    let sums = 0;
    for (const s of setups) {
      const h = happensOf(s);
      expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity|\{[a-z]|vs\./);
      const r = readingsOf(s);
      const n = Number(/f = (\d+) ×/.exec(h.formulas[2]!.worked)![1]);
      const truth = [r.tension, r.speed, n * r.f1];
      h.formulas.forEach((f, i) => {
        const [, sum, answered] = f.worked.split(" = ") as [string, string, string];
        const digits = answered.split(" ")[0]!;
        const said = Number(digits);
        const places = digits.split(".")[1]?.length ?? 0;
        expect(Math.abs(work(sum) - said), f.worked).toBeLessThanOrEqual(0.5000001 / 10 ** places);
        // Four figures of each length and mass: the note is right to about one part in 2,000.
        expect(Math.abs(said - truth[i]!), `${f.worked} is ${truth[i]}`).toBeLessThan(
          0.51 / 10 ** places + truth[i]! * 5e-4,
        );
        sums++;
      });
      if (r.resonance) expect(n).toBe(r.resonance);
    }
    expect(sums).toBe(setups.length * 3);
  });

  test("each button brings the wire into its loops, or changes nothing", () => {
    for (const s of benches)
      for (const n of [1, 2, 3]) {
        const to = inLoops(s, n);
        if (to !== s) expect(readingsOf(to).resonance, JSON.stringify([n, s])).toBe(n);
        expect(to.load).toBeLessThanOrEqual(s.load);
      }
    for (const s of benches.map((b) => ({ ...b, shaker: "vibrator" as const, on: false })))
      for (const n of [1, 2, 3, 4, 5]) {
        const to = drivenIn(s, n);
        const reach = n * readingsOf(s).f1;
        if (reach > HERTZ.min && reach < HERTZ.max) {
          expect(readingsOf(to).resonance, JSON.stringify([n, s])).toBe(n);
          expect(to.on).toBe(true);
        } else if (to !== s) expect(readingsOf(to).resonance).toBe(n);
      }
    for (const cases of [FORK_CASES, VIBRATOR_CASES])
      expect(cases.options.every((o) => o.after)).toBe(true);
  });
});

describe("a pluck", () => {
  test("in the middle it has no even harmonics; near the end it has far more of the higher ones", () => {
    const middle = mixtureOf(INITIAL);
    expect(middle[1]).toBeLessThan(1e-12);
    const end = mixtureOf({ ...INITIAL, pluck: 10 });
    for (let n = 2; n <= 6; n++) expect(end[n - 1]!).toBeGreaterThan(middle[n - 1]! * 1.5);
    // The fifth of the way along is still for the fifth.
    expect(mixtureOf({ ...INITIAL, pluck: 20 })[4]).toBeLessThan(1e-12);
  });
});

describe("the puzzles", () => {
  test("the length where the rider jumps, to a millimetre or two, gives the load", () => {
    const [load] = STRING_PUZZLES;
    if (load?.kind !== "hidden") throw new Error("the first is the hidden load");
    for (const secret of load.secrets) {
      const s = load.start(secret);
      expect(s.can).toBe(true);
      const tuned = inLoops(s, 1);
      // It can be done without leaving the bench it starts on.
      expect(tuned.load).toBe(secret);
      for (const off of [-0.2, 0, 0.2]) {
        const m = loadFromNote(s.fork, (tuned.length + off) / 100, muOf(s.wire), 9.81, 0)!;
        expect(isRight(Number(m.toFixed(1)), secret, load.within), `${m} for ${secret}`).toBe(true);
      }
    }
  });

  test("plucked near the end the note is the same and the higher harmonics are stronger", () => {
    const end = STRING_PUZZLES[1];
    if (end?.kind !== "guess") throw new Error("the second is a guess");
    expect(readingsOf(end.to).f1).toBe(readingsOf(end.from).f1);
    const high = (s: StringState) =>
      mixtureOf(s)
        .slice(1)
        .reduce((a, b) => a + b, 0);
    expect(high(end.to)).toBeGreaterThan(4 * high(end.from));
  });
});
