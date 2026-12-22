import { periodSmallAngle } from "@pa/physics";
import { describe, expect, test } from "bun:test";

import { LENS_LABELS } from "../src/bench-labels-lens";
import { keyRun, OHMS_LAW_LABELS } from "../src/bench-labels-ohms-law";
import { PENDULUM_LABELS } from "../src/bench-labels-pendulum";
import { PINS_LABELS } from "../src/bench-labels-pins";
import { SOLID_LABELS } from "../src/bench-labels-solid";
import { WATER_LABELS } from "../src/bench-labels-water";
import { LENS_LESSON } from "../src/lesson-lens";
import { OHMS_LAW_LESSON } from "../src/lesson-ohms-law";
import { PENDULUM_LESSON } from "../src/lesson-pendulum";
import { PINS_LESSON } from "../src/lesson-pins";
import { SOLID_LESSON } from "../src/lesson-solid";
import { WATER_LESSON } from "../src/lesson-water";
import { ohmsLaw } from "../src/ohms-law";
import { simplePendulum } from "../src/simple-pendulum";

// The right and wrong labels' numbers (GoodBadLabels board) against the analytic result, where
// there is one, and against what the precaution is for: the right way is the better answer.
const n = (s: string | undefined) => Number(s);
const [count, swing] = PENDULUM_LABELS.labels.measure!;

describe("the pendulum's labels", () => {
  test("counting from one times one swing fewer: t falls by T, divided by the same 20", () => {
    const t0 = n(count!.good.t);
    const t1 = n(count!.bad.t);
    expect(t0 - t1).toBeCloseTo(t0 / simplePendulum.swings, 2);
    // g ∝ 1/T², so g rises by (20/19)².
    expect(n(count!.bad.g) / n(count!.good.g)).toBeCloseTo((20 / 19) ** 2, 2);
  });

  test("a small swing is close to 2π√(l/g); a wide one is longer, so g comes out low", () => {
    const T0 = periodSmallAngle({ length: simplePendulum.length, g: 9.80665 });
    expect(n(swing!.good.T)).toBeCloseTo(T0, 2);
    // Period at 30°: T₀(1 + θ²/16 + 11θ⁴/3072), to 0.1 ms.
    const th = Math.PI / 6;
    expect(n(swing!.bad.T)).toBeCloseTo(T0 * (1 + th ** 2 / 16 + (11 * th ** 4) / 3072), 3);
    expect(n(swing!.bad.g)).toBeLessThan(n(swing!.good.g));
  });
});

describe("Ohm's law's label", () => {
  test("with the key opened between readings, the line gives the cells' own E and r", () => {
    const opened = keyRun(false);
    // The line runs through the voltmeter across the cells: E and r within the cells' drift.
    expect(opened.emf).toBeCloseTo(ohmsLaw.cell.emf, 1);
    expect(opened.r).toBeCloseTo(ohmsLaw.cell.internalResistance, 0);
  });

  test("leaving the key closed makes the line steeper: r comes out high", () => {
    const [key] = OHMS_LAW_LABELS.labels.measure!;
    expect(n(key!.bad.r)).toBeGreaterThan(n(key!.good.r));
  });
});

describe("the lenses' labels", () => {
  test("the sharpest image is at 1/v = 1/f − 1/u: v = 30.0 cm for u = 30.0 cm, f = 15.0 cm", () => {
    const [sharp] = LENS_LABELS.labels.measure!;
    expect(sharp!.good).toEqual({ u: "30.0", v: "30.0", f: "15.0" });
    expect(n(sharp!.bad.v)).toBeGreaterThan(30);
  });

  test("no parallax is at the image, and a pin short of it gives f short", () => {
    const [p] = PINS_LABELS.labels.measure!;
    expect(n(p!.good.v)).toBeCloseTo(30, 0);
    expect(n(p!.bad.f)).toBeLessThan(n(p!.good.f));
    expect(n(p!.bad.apart)).toBeGreaterThan(1);
  });
});

describe("the mixtures' labels", () => {
  test("no stirring or no lid loses heat: the highest temperature is lower", () => {
    const [lid, stir] = WATER_LABELS.labels.measure!;
    // With no loss at all, 50 cm³ at 65 °C and 50 cm³ at 28 °C in the copper calorimeter.
    const mixed = (50 * 4200 * 65 + (50 * 4200 + 50 * 390) * 28) / (100 * 4200 + 50 * 390);
    expect(n(lid!.good.theta)).toBeLessThanOrEqual(mixed);
    expect(n(lid!.bad.theta)).toBeLessThan(n(lid!.good.theta));
    expect(n(stir!.bad.theta)).toBeLessThan(n(stir!.good.theta));
  });

  test("boiling water carried in on the solid makes c come out high", () => {
    const [shake] = SOLID_LABELS.labels.measure!;
    expect(n(shake!.good.c)).toBeGreaterThan(350);
    expect(n(shake!.good.c)).toBeLessThan(400);
    expect(n(shake!.bad.c)).toBeGreaterThan(n(shake!.good.c));
  });
});

describe("the step times", () => {
  // The strip shows the steps' total and the lesson details show the practical's: one answer.
  test.each([
    [PENDULUM_LABELS, PENDULUM_LESSON],
    [OHMS_LAW_LABELS, OHMS_LAW_LESSON],
    [LENS_LABELS, LENS_LESSON],
    [PINS_LABELS, PINS_LESSON],
    [WATER_LABELS, WATER_LESSON],
    [SOLID_LABELS, SOLID_LESSON],
  ])("$experiment: the steps add up to the lesson's time", (labels, lesson) => {
    const total = Object.values(labels.minutes).reduce((sum, m) => sum + m, 0);
    expect(total).toBe(lesson.minutes);
  });
});
