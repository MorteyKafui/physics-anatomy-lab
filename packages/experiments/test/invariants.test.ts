import { describe, expect, test } from "bun:test";
import type { Finding } from "@pa/analysis";
import { replay, type Attempt, type LabEvent } from "@pa/engine";
import * as fc from "fast-check";

import {
  EXAM_MINUTES,
  EXAM_PARTS,
  examClock,
  markLensScript,
  markMixturesScript,
  markOhmsLawScript,
  markPinsScript,
  markScript,
  markSolidScript,
  solidPeak,
  solidProjection,
  solidThermometer,
  type MarkedSection,
} from "../src";

/** The unwritten rules of the exam's marks and the benches (docs/explanation/invariants.md). */

type Marked = { sections: MarkedSection[]; got: number; of: number };
type Facts = Record<string, unknown>;

const count = fc.integer({ min: 0, max: 7 });
const list = (...ids: string[]) =>
  fc
    .array(
      fc.record({
        rule: fc.constantFrom(...ids),
        column: fc.constantFrom("slope", "g", "T", "T²", "f", "c", "r", "E", "W", "m1", "a"),
        rows: fc.array(fc.constantFrom("1", "2", "3"), { maxLength: 3 }),
      }),
      { maxLength: 5 },
    )
    .map((l) => l as unknown as Finding[]);
const table = list(
  "table-derived-arithmetic",
  "table-heading-unit",
  "table-precision-vs-instrument",
  "table-inconsistent-decimals",
  "table-unit-slip",
  "table-mean-arithmetic",
);
const graph = list(
  "graph-scale-small",
  "graph-off-sheet",
  "graph-misplotted",
  "graph-points-missing",
  "graph-line-slope",
  "graph-line-unbalanced",
  "graph-line-mean",
  "graph-triangle-small",
  "graph-triangle-off-line",
  "graph-triangle-on-point",
);
const names = fc.subarray(["T", "T²", "a", "b"]);
const flags = (...keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, fc.boolean()])) as Record<string, fc.Arbitrary<unknown>>;
const counts = (...keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, count])) as Record<string, fc.Arbitrary<unknown>>;
const shared = {
  table,
  graph,
  analysis: list("analysis-value", "analysis-unit", "analysis-sig-figs"),
  ...counts("precautions"),
  ...flags("tabulated", "plotted", "rightGraph", "line", "triangle"),
};

const SCRIPTS: Record<
  string,
  { mark: (f: never) => Marked; facts: Record<string, fc.Arbitrary<unknown>> }
> = {
  pendulum: {
    mark: markScript,
    facts: {
      ...shared,
      ...flags("assembled", "threadInCork", "tSquaredAgainstL", "slope", "g"),
      ...counts("lengths"),
      columns: names.map((l) => l.map((id) => ({ id, symbol: id }))),
    },
  },
  "ohms-law": {
    mark: markOhmsLawScript,
    facts: {
      ...shared,
      ...flags(
        "wired",
        "voltmeterAcross",
        "noContact",
        "keyOpened",
        "iAgainstV",
        "slope",
        "E",
        "r",
      ),
      ...counts("positions"),
      meanColumns: names,
    },
  },
  lens: {
    mark: markLensScript,
    facts: {
      ...shared,
      ...flags("coaxial", "centreMarks", "m1", "m2", "f"),
      ...counts("distances", "blurred"),
      // The line meets two axes: 1/v and 1/u.
      intercepts: fc.integer({ min: 0, max: 2 }),
      reciprocalColumns: names,
    },
  },
  pins: {
    mark: markPinsScript,
    facts: {
      ...shared,
      ...flags("tipsLevel", "eyeOnAxis", "slope", "f"),
      ...counts("distances", "parallaxLeft"),
      formulaColumns: names,
    },
  },
  mixtures: {
    mark: markMixturesScript,
    facts: {
      ...shared,
      ...flags("covered", "stirred", "slope", "intercept", "W"),
      ...counts("volumes", "early"),
      formulaColumns: names,
    },
  },
  solid: {
    mark: markSolidScript,
    facts: {
      ...shared,
      ...flags("covered", "stirred", "pastHighest", "T", "c"),
      ...counts("weighed", "transfer", "minutes"),
    },
  },
};

describe("M1 marks", () => {
  for (const [name, { mark, facts }] of Object.entries(SCRIPTS)) {
    test(`${name}: every script has the same total, and no mark is below 0 or above what it is out of`, async () => {
      await fc.assert(
        fc.property(fc.record(facts), (f) => {
          const m = mark(f as never);
          expect(m.of).toBe(name === "pendulum" ? 24 : 25);
          for (const s of m.sections) {
            expect(s.items.reduce((n, i) => n + i.of, 0)).toBe(s.of);
            for (const i of s.items) {
              expect(i.got).toBeGreaterThanOrEqual(0);
              expect(i.got).toBeLessThanOrEqual(i.of);
              expect(Number.isInteger(i.got)).toBe(true);
              // A mark lost always says why.
              expect(i.lost !== undefined).toBe(i.got < i.of);
            }
          }
        }),
      );
    });

    test(`${name}: one more mistake never earns marks`, async () => {
      await fc.assert(
        fc.property(
          fc.record(facts),
          fc.constantFrom("table", "graph", "analysis"),
          fc.nat(),
          (f, where, pick) => {
            const found = (f as Facts)[where] as Finding[];
            if (!found.length) return;
            const fewer = found.filter((_, i) => i !== pick % found.length);
            expect(mark({ ...f, [where]: fewer } as never).got).toBeGreaterThanOrEqual(
              mark(f as never).got,
            );
          },
        ),
      );
    });
  }
});

test("M2 the exam's parts fill the hour, and its time left never grows", async () => {
  const at = fc.integer({ min: -1e6, max: 5e6 });
  await fc.assert(
    fc.property(at, at, (p, q) => {
      const [a, b] = [examClock(0, Math.min(p, q)), examClock(0, Math.max(p, q))];
      expect(b.left).toBeLessThanOrEqual(a.left);
      expect(b.part).toBeGreaterThanOrEqual(a.part);
      expect(a.over).toBe(a.left === 0);
      const rest = EXAM_PARTS.slice(a.part + 1).reduce((n, x) => n + x.minutes * 60_000, 0);
      if (!a.over) expect(a.partLeft + rest).toBe(a.left);
      expect(a.left).toBeLessThanOrEqual(EXAM_MINUTES * 60_000);
    }),
  );
});

describe("the hot solid's bench", () => {
  const attempt: Attempt = {
    id: "a",
    experimentId: "method-of-mixtures-solid",
    mode: "guided",
    seed: 1,
    createdAt: 0,
    updatedAt: 0,
    formatVersion: 1,
  };
  const bench = (l: { kind: string; data: object }[]) =>
    replay(
      solidProjection,
      attempt,
      l.map(
        (e, i) =>
          ({ ...e, id: `${i}`, attemptId: "a", seq: i + 1, device: "d", at: i }) as LabEvent,
      ),
    );
  const put = (from: number) =>
    fc.array(
      fc.oneof(
        fc.record({
          kind: fc.constant("calorimeter.fill"),
          data: fc.record({ to: fc.double({ min: from, max: 160, noNaN: true }) }),
        }),
        fc.record({
          kind: fc.constantFrom("lid.set", "stirrer.set"),
          data: fc.record({ on: fc.boolean() }),
        }),
        fc.record({
          kind: fc.constant("solid.transfer"),
          data: fc.record({
            after: fc.double({ min: 0, max: 600, noNaN: true }),
            shaken: fc.boolean(),
            gently: fc.boolean(),
          }),
        }),
        fc.record({ kind: fc.constant("calorimeter.empty"), data: fc.constant({}) }),
      ),
      { maxLength: 8 },
    );

  test("P9 with more than a splash of water, it always has a temperature between room and boiling", async () => {
    await fc.assert(
      fc.property(put(4), fc.double({ min: 0, max: 3600, noNaN: true }), (l, t) => {
        const b = bench(l);
        const now = solidThermometer(b, t);
        // To rounding: the moment the solid goes in, 28 can come out as 27.999999999999996.
        expect(now).toBeGreaterThanOrEqual(28 - 1e-9);
        expect(now).toBeLessThanOrEqual(100 + 1e-9);
        if (b.transfer) expect(solidPeak(b).temperature).toBeGreaterThanOrEqual(now - 1e-6);
      }),
    );
  });

  test.failing("P10 whatever water the bench accepts, it has a temperature", () => {
    // 2 g of water less the 3 g splashed out is −1 g. The lab only ever fills with 50 g.
    const b = bench([
      { kind: "calorimeter.fill", data: { to: 2 } },
      { kind: "solid.transfer", data: { after: 0, shaken: true, gently: false } },
    ]);
    expect(solidThermometer(b, 60)).toBeGreaterThan(20);
  });
});
