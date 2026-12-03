import { describe, expect, test } from "bun:test";

import { keyStep, parseTyped, snapTo } from "../src/app/lab/precise-control";

describe("precise controls", () => {
  test("snap to the least count without float dust, so 20.0 cm is exactly 20.0", () => {
    expect(snapTo(19.7 + 0.1 + 0.1 + 0.1, 0.1)).toBe(20);
    expect(snapTo(80.04, 0.1)).toBe(80);
    expect(snapTo(80.06, 0.1)).toBe(80.1);
    expect(snapTo(1.23456, 0.001)).toBe(1.235);
  });

  test("arrow keys move by the small step, with Shift by the large one; Page keys by ten", () => {
    const steps = { fine: 0.1, coarse: 1 };
    expect(keyStep("ArrowUp", false, steps)).toBe(0.1);
    expect(keyStep("ArrowLeft", false, steps)).toBe(-0.1);
    expect(keyStep("ArrowRight", true, steps)).toBe(1);
    expect(keyStep("PageDown", false, steps)).toBe(-10);
    expect(keyStep("a", false, steps)).toBeUndefined();
  });

  test("a typed value is read the way people type it", () => {
    expect(parseTyped("20")).toBe(20);
    expect(parseTyped(" 20,5 cm")).toBe(20.5);
    expect(parseTyped("cm")).toBeUndefined();
  });
});
