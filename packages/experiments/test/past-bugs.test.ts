import type { Attempt, LabEvent, NewEvent } from "@pa/engine";
import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import {
  benchProjection,
  decideLensSequence,
  decidePinsSequence,
  decideSequence,
  initialBench,
  initialLensBench,
  initialPinsBench,
  lensBenchProjection,
  markLensScript,
  markMixturesScript,
  markOhmsLawScript,
  markPinsScript,
  nextOhmsLawReading,
  ohmsLaw,
  pinsBenchProjection,
  TERMINALS,
  type BenchCommand,
  type LensBenchCommand,
  type MarkedSection,
  type PinsBenchCommand,
} from "../src";

/**
 * Each bug found in this package, as the general rule it broke (docs/explanation/past-bugs.md).
 * Every test here was seen to fail with its bug put back.
 */

const attempt = (experimentId: string): Attempt => ({
  id: "a",
  experimentId,
  mode: "guided",
  seed: 424242,
  createdAt: 0,
  updatedAt: 0,
  formatVersion: 1,
  experimentVersion: "1.0.0",
});
const log = (news: readonly NewEvent[]) =>
  news.map((e, i): LabEvent => ({
    ...e,
    id: `${i}`,
    attemptId: "a",
    seq: i + 1,
    device: "d",
    at: 0,
  }));

describe("Fix it for me", () => {
  // Swapping a meter's leads was refused as a short, because each lead was judged on the bench as
  // it was before any of them; a half-done fix left the meter unjoined.
  const terminal = fc.constantFrom(...TERMINALS);
  const lead = fc.record({
    type: fc.constantFrom("connect" as const, "disconnect" as const),
    from: terminal,
    to: terminal,
  });
  const circuit = fc.array(
    fc.oneof(
      { weight: 4, arbitrary: lead },
      fc.constantFrom<BenchCommand>({ type: "close-key" }, { type: "open-key" }),
      fc.record({ type: fc.constant("press-jockey" as const), at: fc.constantFrom(0.2, 0.6) }),
      fc.constant<BenchCommand>({ type: "lift-jockey" }),
    ),
    { maxLength: 14 },
  ) as fc.Arbitrary<BenchCommand[]>;

  test("Ohm's law: each action is judged on the bench the ones before it left", async () => {
    await fc.assert(
      fc.property(circuit, (commands) => {
        const a = attempt("ohms-law");
        const whole = decideSequence(initialBench(a), commands, 0);
        let bench = initialBench(a);
        const oneByOne = commands.flatMap((c) => {
          const d = decideSequence(bench, [c], 0);
          bench = d.events.reduce((b, e) => benchProjection.apply(b, log([e])[0]!), bench);
          return d.events;
        });
        expect(whole.events).toEqual(oneByOne);
      }),
      { numRuns: 500 },
    );
  });

  const place = fc.integer({ min: 0, max: 100 }).map((n) => n / 100);
  test("the lens and the pins: the same, and a replay ends on the bench it promised", async () => {
    const lens = fc.array(
      fc.record({
        type: fc.constant("move"),
        part: fc.constantFrom("object", "lens", "screen"),
        to: place,
      }),
      { maxLength: 8 },
    ) as fc.Arbitrary<LensBenchCommand[]>;
    const pins = fc.array(
      fc.record({
        type: fc.constant("move"),
        part: fc.constantFrom("object", "lens", "pin"),
        to: place,
      }),
      { maxLength: 8 },
    ) as fc.Arbitrary<PinsBenchCommand[]>;
    await fc.assert(
      fc.property(lens, pins, (l, p) => {
        const a = initialLensBench(attempt("converging-lens"));
        const one = decideLensSequence(a, l);
        let lensNow = a;
        const lensEach = l.flatMap((c) => {
          const d = decideLensSequence(lensNow, [c]);
          lensNow = d.bench;
          return d.events;
        });
        expect(one.events).toEqual(lensEach);
        expect(log(one.events).reduce((n, e) => lensBenchProjection.apply(n, e), a)).toEqual(
          one.bench,
        );
        const b = initialPinsBench(attempt("converging-lens-pins"));
        const two = decidePinsSequence(b, p);
        let pinsNow = b;
        const pinsEach = p.flatMap((c) => {
          const d = decidePinsSequence(pinsNow, [c]);
          pinsNow = d.bench;
          return d.events;
        });
        expect(two.events).toEqual(pinsEach);
        expect(log(two.events).reduce((n, e) => pinsBenchProjection.apply(n, e), b)).toEqual(
          two.bench,
        );
      }),
    );
  });
});

describe("the readings the coach asks for", () => {
  test("Ohm's law: in whatever order they are taken, every place is read twice", async () => {
    // The plan stopped after PJ increasing, so a beginner had one reading a place and no means.
    const places = ohmsLaw.jockeyPositions;
    await fc.assert(
      fc.property(fc.array(fc.constantFrom(...places), { maxLength: 9 }), (first) => {
        const taken: number[] = [...first];
        for (
          let next = nextOhmsLawReading(taken);
          next !== undefined;
          next = nextOhmsLawReading(taken)
        ) {
          taken.push(next === "none" ? 0 : next);
          if (taken.length > 60) throw new Error("the coach never stops asking");
        }
        for (const p of places)
          expect(taken.filter((x) => Math.abs(x - p) < 1e-9).length).toBeGreaterThanOrEqual(2);
      }),
    );
  });
});

describe("an exam with no readings", () => {
  // A table typed in with nothing measured earned marks for readings "with no mistakes in them".
  type Marked = { sections: MarkedSection[] };
  const b = fc.boolean();
  const typed = {
    tabulated: fc.constant(true),
    table: fc.constant([]),
    plotted: b,
    line: b,
    triangle: b,
    graph: fc.constant([]),
    analysis: fc.constant([]),
    precautions: fc.nat(3),
    rightGraph: b,
    slope: b,
    f: b,
  };
  const columns = fc.subarray(["a", "b"]);
  const zero = fc.constant(0);
  const scripts: Record<
    string,
    [(f: never) => Marked, Record<string, fc.Arbitrary<unknown>>, string[]]
  > = {
    lens: [
      markLensScript,
      {
        ...typed,
        coaxial: b,
        centreMarks: b,
        distances: zero,
        blurred: zero,
        reciprocalColumns: columns,
        intercepts: fc.nat(2),
        m1: b,
        m2: b,
      },
      ["sharp", "coaxial", "centreMarks"],
    ],
    pins: [
      markPinsScript,
      {
        ...typed,
        tipsLevel: b,
        eyeOnAxis: b,
        distances: zero,
        parallaxLeft: zero,
        formulaColumns: columns,
      },
      ["noParallax", "eyeOnAxis"],
    ],
    mixtures: [
      markMixturesScript,
      {
        ...typed,
        covered: b,
        stirred: b,
        volumes: zero,
        early: zero,
        formulaColumns: columns,
        intercept: b,
        W: b,
      },
      ["highest"],
    ],
    "ohms-law": [
      markOhmsLawScript,
      {
        ...typed,
        wired: b,
        voltmeterAcross: b,
        positions: zero,
        noContact: fc.constant(false),
        keyOpened: b,
        meanColumns: columns,
        iAgainstV: b,
        E: b,
        r: b,
      },
      ["keyOpened"],
    ],
  };
  for (const [name, [mark, facts, taken]] of Object.entries(scripts))
    test(`${name}: earns nothing for how they were taken, whatever else is on the script`, async () => {
      await fc.assert(
        fc.property(fc.record(facts), (f) => {
          const items = mark(f as never).sections.flatMap((s) => s.items);
          for (const id of taken) expect(items.find((i) => i.id === id)).toMatchObject({ got: 0 });
        }),
      );
    });
});
