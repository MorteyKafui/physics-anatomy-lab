import { describe, expect, test } from "bun:test";

import {
  checkRuleReading,
  checkStopwatchReading,
  parallaxShift,
  stopwatchDrillTimes,
} from "../src/app/lab/drills/logic";

describe("reading the stopwatch", () => {
  test("its readings are the bench's own: 20 swings at the plan's lengths, to its least count", () => {
    const times = stopwatchDrillTimes();
    expect(times.length).toBeGreaterThanOrEqual(3);
    for (const t of times) expect(Number(t.toFixed(2))).toBe(t);
  });

  test("the reading written to the least count is right", () => {
    expect(checkStopwatchReading("35.93", 35.93, 0.01)).toBe("right");
    expect(checkStopwatchReading(" 35.93 s", 35.93, 0.01)).toBe("right");
  });

  test("a reading cut short is the right value but not to the least count", () => {
    expect(checkStopwatchReading("35.9", 35.93, 0.01)).toBe("short");
    expect(checkStopwatchReading("36", 35.93, 0.01)).toBe("short");
  });

  test("anything else is wrong, and an empty answer is not yet an answer", () => {
    expect(checkStopwatchReading("39.53", 35.93, 0.01)).toBe("wrong");
    expect(checkStopwatchReading("", 35.93, 0.01)).toBe("empty");
  });
});

describe("reading the metre rule without parallax", () => {
  test("with the eye level there is no shift; above or below, the mark seems to move", () => {
    expect(parallaxShift("level")).toBe(0);
    expect(parallaxShift("above")).toBeGreaterThan(0);
    expect(parallaxShift("below")).toBe(-parallaxShift("above"));
  });

  test("only a reading taken with the eye level counts, to the rule's 0.1 cm", () => {
    expect(checkRuleReading("80.0", 80, "level")).toBe("right");
    expect(checkRuleReading("80", 80, "level")).toBe("short");
    expect(checkRuleReading("80.4", 80, "above")).toBe("parallax");
    expect(checkRuleReading("80.0", 80, "above")).toBe("parallax");
    expect(checkRuleReading("79.2", 80, "level")).toBe("wrong");
  });
});
