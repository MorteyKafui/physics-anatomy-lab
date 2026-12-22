import { describe, expect, test } from "bun:test";
import { STEPS } from "@pa/engine";

import {
  convergingLens,
  hotSolid,
  lensPins,
  methodOfMixtures,
  ohmsLaw,
  simplePendulum,
} from "../src";
import { OHMS_LAW_FIX } from "../src/fix-ohms-law";
import { OHMS_LAW_REVISION } from "../src/revision-ohms-law";
import { PENDULUM_REVISION } from "../src/revision-pendulum";
import { revisionRows } from "../src/revision-sheet";
import { REVISION_PRACTICALS } from "../src/revision-sheets";

/** The practicals in the lab: every one, and every one added later, must have a revision sheet. */
const LAB = [
  simplePendulum.id,
  ohmsLaw.id,
  convergingLens.id,
  lensPins.id,
  methodOfMixtures.id,
  hotSolid.id,
];

describe("every practical in the lab", () => {
  test.each(LAB)("%s has a revision sheet", (id) => {
    expect(REVISION_PRACTICALS.map((p) => p.experiment)).toContain(id);
  });

  for (const p of REVISION_PRACTICALS) {
    describe(p.experiment, () => {
      const rows = revisionRows(p);

      test("is built on its own Fix the experiment", () => {
        expect(p.fix.experiment).toBe(p.experiment);
      });

      test("has a row for every mistake, each at a step of the lab", () => {
        expect(rows.map((r) => r.cause).sort()).toEqual(p.fix.causes.map((c) => c.id).sort());
        for (const r of rows) expect(STEPS).toContain(r.step);
      });

      test("puts the largest effect first and the mistakes that change nothing last", () => {
        const size = rows
          .filter((r) => r.changes)
          .map((r) => Math.max(...r.effects.map((e) => Math.abs(e.fraction))));
        expect(size).toEqual([...size].sort((a, b) => b - a));
        const firstNil = rows.findIndex((r) => !r.changes);
        if (firstNil >= 0) expect(rows.slice(firstNil).every((r) => !r.changes)).toBe(true);
        expect(rows.some((r) => r.changes)).toBe(true);
      });

      test("has numbers to remember, precautions and sources of error", () => {
        expect(p.numbers.length).toBeGreaterThanOrEqual(4);
        for (const n of p.numbers) expect(n.value).not.toMatch(/NaN|Infinity|undefined/);
        expect(p.precautions.length).toBeGreaterThanOrEqual(4);
        expect(p.sources.length).toBeGreaterThanOrEqual(3);
      });
    });
  }
});

describe("the effects are the physics", () => {
  test("counting from one makes g high by (N ⁄ (N − 1))² − 1", () => {
    const row = revisionRows(PENDULUM_REVISION).find((r) => r.cause === "count-from-one")!;
    const N = simplePendulum.swings;
    expect(row.effects[0]!.fraction).toBeCloseTo((N / (N - 1)) ** 2 - 1, 3);
  });

  test("a heavier bob changes nothing, so it goes last", () => {
    const rows = revisionRows(PENDULUM_REVISION);
    expect(rows.at(-1)!.cause).toBe("heavier-bob");
    expect(rows.at(-1)!.changes).toBe(false);
  });

  test("a voltmeter zero error moves E by one division and leaves r", () => {
    const row = revisionRows(OHMS_LAW_REVISION).find((r) => r.cause === "voltmeter-zero")!;
    const [r, E] = row.effects;
    expect(r!.none).toBe(true);
    expect(E!.change).toBeCloseTo(ohmsLaw.voltmeter.resolution, 6);
    expect(OHMS_LAW_FIX.causes.length).toBe(revisionRows(OHMS_LAW_REVISION).length);
  });
});
