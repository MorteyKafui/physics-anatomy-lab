import { describe, expect, test } from "bun:test";

import {
  LENGTHS,
  nextReading,
  PENDULUM_STANDARD_TABLE,
  READING_PLAN,
  readingsIntoTable,
  allAtOneLength,
  tableForReadings,
} from "../src";

const at = (l: number, t = 35.9) => ({ id: `${l}-${t}`, l, t });

describe("the readings the coach asks for next", () => {
  test("the plan is five lengths across the bench's range, timed twice each", () => {
    expect(READING_PLAN.lengths).toHaveLength(5);
    expect(READING_PLAN.lengths[0]).toBe(LENGTHS.min);
    expect(READING_PLAN.lengths.at(-1)).toBe(LENGTHS.max);
    expect(READING_PLAN.timings).toBe(2);
  });

  test("starts at the length the bench is set to, if it is in the plan", () => {
    expect(nextReading([], 0.7)).toEqual({ length: 0.7, timing: 1 });
  });

  test("times each length twice before moving on, then the nearest length not yet done", () => {
    expect(nextReading([at(0.7)], 0.7)).toEqual({ length: 0.7, timing: 2 });
    const next = nextReading([at(0.7), at(0.7, 36)], 0.7);
    expect(next?.timing).toBe(1);
    expect(next?.length).not.toBe(0.7);
    expect(READING_PLAN.lengths).toContain(next!.length);
  });

  test("off the plan, it asks for the plan length nearest the bench", () => {
    expect(nextReading([], 0.8)).toEqual({ length: 0.85, timing: 1 });
  });

  test("is done when every length has two timings", () => {
    const all = READING_PLAN.lengths.flatMap((l) => [at(l), at(l, 36)]);
    expect(nextReading(all, 1)).toBeUndefined();
  });
});

describe("a warning when every reading was taken at one length", () => {
  test("two or more readings, all at one length", () => {
    expect(allAtOneLength([at(0.8), at(0.8, 36)])).toBe(true);
    expect(allAtOneLength([at(0.8)])).toBe(false);
    expect(allAtOneLength([at(0.8), at(0.9)])).toBe(false);
  });
});

describe("filling the table, one row per length, no timing left out", () => {
  const standard = { columns: [...PENDULUM_STANDARD_TABLE], rows: [] };

  test("a length timed more often than the table has repeats widens the table", () => {
    const readings = [at(0.8, 35.9), at(0.8, 35.95), at(0.8, 36.01)];
    const wider = tableForReadings(standard, readings);
    expect(wider.columns.filter((c) => c.role === "repeat")).toHaveLength(3);
    let n = 0;
    const cells = readingsIntoTable(wider, readings, () => `r${(n += 1)}`);
    expect(cells.filter((c) => c.row === "r1").map((c) => c.value)).toEqual([
      "0.800",
      "35.90",
      "35.95",
      "36.01",
    ]);
  });

  test("a table with room enough is left as it is", () => {
    expect(tableForReadings(standard, [at(0.8), at(0.9)])).toBe(standard);
  });
});
