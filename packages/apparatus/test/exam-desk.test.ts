import { benchPeriod, EXAM_MINUTES, EXAM_PARTS } from "@pa/experiments";
import { describe, expect, test } from "bun:test";

import { EXAM_DESK_LIVE, EXAM_DESK_SVG } from "../src/exam-desk/art";
import { calculatorAt, EXAM_DESK_END, pencilAt } from "../src/exam-desk/live";

// The drawing is generated (figures/exam-desk/build.mjs), so it is checked against the lab here:
// if a part's minutes or the bench's timing change, this says to build the figure again.
describe("the exam desk", () => {
  test("the clock's face has the exam's own parts, each as wide as it is long", () => {
    const sectors = [...EXAM_DESK_SVG.matchAll(/data-sec="(\d+)"/g)].map((m) => Number(m[1]));
    expect(sectors).toEqual(EXAM_PARTS.map((_, i) => i));
    expect(EXAM_MINUTES).toBe(60);
  });

  test("the script's readings are the lab's: 20 swings at six lengths, and g from the line", () => {
    for (const l of [0.5, 0.6, 0.7, 0.8, 0.9, 1.0]) {
      const t = (20 * benchPeriod(9.81, l)).toFixed(2);
      expect(EXAM_DESK_SVG).toContain(`>${l.toFixed(3)}<`);
      expect(EXAM_DESK_SVG).toContain(`>${t}<`);
      expect(EXAM_DESK_LIVE.calc.periods).toContain((Number(t) / 20).toFixed(3));
    }
    expect(EXAM_DESK_SVG).toContain(`slope = ${EXAM_DESK_LIVE.calc.slope}`);
    expect(EXAM_DESK_SVG).toContain(`g = 4π² ÷ slope = ${EXAM_DESK_LIVE.calc.g}`);
    expect(Math.abs(Number(EXAM_DESK_LIVE.calc.g) - 9.81)).toBeLessThan(0.1);
  });

  test("everything is written inside the hour, in order, and the marks come after it", () => {
    const marks = EXAM_DESK_LIVE.all;
    expect(EXAM_DESK_SVG.match(/data-w="/g)?.length).toBe(marks.length);
    for (const [from, to] of marks) {
      expect(to).toBeGreaterThan(from);
      expect(to).toBeLessThan(EXAM_DESK_END);
      expect(from < 60 === to < 60).toBe(true);
    }
  });

  test("the pencil moves without a jump, all through the hour", () => {
    let [x, y] = pencilAt(0);
    for (let m = 0.02; m <= 60; m += 0.02) {
      const [u, v] = pencilAt(m);
      expect(Math.hypot(u - x, v - y)).toBeLessThan(45);
      [x, y] = [u, v];
    }
    // Before the clock starts it is where the question begins.
    expect(pencilAt(-1)).toEqual(pencilAt(0));
  });

  test("the calculator works out each period, then the slope, then g", () => {
    expect(calculatorAt(10)).toBe("0");
    expect(calculatorAt(30.1)).toBe(EXAM_DESK_LIVE.calc.periods[0]!);
    expect(calculatorAt(56)).toBe(EXAM_DESK_LIVE.calc.slope);
    expect(calculatorAt(59)).toBe(EXAM_DESK_LIVE.calc.g);
  });
});
