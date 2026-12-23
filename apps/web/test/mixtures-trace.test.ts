import { expect, test } from "bun:test";

import { TRACE_POINTS, traceSeconds } from "../src/app/lab/mixtures/trace";

test("for the first minutes the trace has a point for every second", () => {
  expect(traceSeconds(0)).toEqual([0]);
  expect(traceSeconds(3)).toEqual([0, 1, 2, 3]);
  expect(traceSeconds(200)).toHaveLength(201);
});

test("however long ago the pour was, the trace stays small and ends now", () => {
  for (const latest of [257, 1000, 3601, 86_400, 30 * 86_400]) {
    const at = traceSeconds(latest);
    expect(at.length).toBeLessThanOrEqual(TRACE_POINTS + 2);
    expect(at[0]).toBe(0);
    expect(at.at(-1)).toBe(latest);
    expect(at.every((s, i) => i === 0 || s > at[i - 1]!)).toBe(true);
  }
});
