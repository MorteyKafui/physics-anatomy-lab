import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import {
  acceptedScale,
  axisEnd,
  checkAnswer,
  checkQuote,
  deletedResiduals,
  DIMENSIONLESS,
  findOutlier,
  formatSigFigs,
  parseUnit,
  quotedUncertainty,
  suggestAxis,
  suspectedUnitSlip,
  toSigFigs,
  UNITS,
} from "../src";

/**
 * The unwritten rules of figures, units, fits and graphs (docs/explanation/invariants.md).
 */

const value = fc.double({ min: 1e-3, max: 1e5, noNaN: true });
const own = (v: number, n = 3) =>
  checkAnswer({ value: formatSigFigs(v, n), unit: "" }, { value: v, dims: DIMENSIONLESS }, n);
const quoted = (u: number) => {
  const q = quotedUncertainty(u);
  const text = q.value.toFixed(q.decimals);
  return checkQuote({ value: text, uncertainty: text }, u);
};

describe("significant figures", () => {
  test("F1 rounding keeps the order of two values, and the lab's own answer is near enough", async () => {
    await fc.assert(
      fc.property(value, value, (a, b) => {
        expect(toSigFigs(Math.min(a, b), 3)).toBeLessThanOrEqual(toSigFigs(Math.max(a, b), 3));
        expect(own(a).value).toBe("ok");
      }),
    );
  });

  test("F2 the lab's own answer has the figures the lab asks for", async () => {
    // Copper's specific heat capacity to three figures is 390, once read as two: "too few".
    expect(own(390.2).sigFigs).toBe("ok");
    await fc.assert(
      fc.property(value, fc.integer({ min: 1, max: 5 }), (v, n) => own(v, n).sigFigs === "ok"),
    );
  });

  test("F2 a decimal place too few or too many is still seen", async () => {
    // Only a whole number's final zeros can be read two ways.
    await fc.assert(
      fc.property(fc.integer({ min: 101, max: 994 }), (m) => {
        const as = (text: string) =>
          checkAnswer({ value: text, unit: "" }, { value: m / 100, dims: DIMENSIONLESS }).sigFigs;
        expect(as((m / 100).toFixed(2))).toBe("ok");
        expect(as((m / 100).toFixed(1))).toBe("too-few");
        expect(as((m / 100).toFixed(3))).toBe("too-many");
      }),
    );
  });

  test("F3 rounding is the same either side of zero", async () => {
    // 4150 rounded to 4200, but −4150 to −4100.
    expect(toSigFigs(-4150, 2)).toBe(-4200);
    await fc.assert(
      fc.property(value, fc.integer({ min: 1, max: 5 }), (v, n) =>
        Object.is(toSigFigs(-v, n), -toSigFigs(v, n)),
      ),
    );
  });
});

describe("quoted uncertainties", () => {
  test("Q1 the lab's own uncertainty is within its own factor of two", async () => {
    await fc.assert(fc.property(value, (u) => quoted(u).uncertainty && quoted(u).decimals));
  });

  test("Q2, Q3 the lab's own uncertainty has the figures the lab asks for", async () => {
    // 0.196 was written 0.20, and the 0 of 23 written as 20 was counted.
    for (const u of [0.196, 1.95, 23, 0.96, 96]) expect(quoted(u).figures).toBe(true);
    await fc.assert(fc.property(value, (u) => quoted(u).figures));
  });
});

describe("units", () => {
  const offered = Object.values(UNITS).flat();
  const agrees = (u: (typeof offered)[number]) =>
    Math.abs((parseUnit(u.symbol)?.value ?? 0) / u.toSI - 1) < 1e-9;

  test("U2 every unit a column offers can be read in a formula, at the same size", () => {
    // ml, l and kHz were not known, and mN was read as a metre newton.
    expect(offered.filter((u) => !agrees(u)).map((u) => u.symbol)).toEqual([]);
  });

  test("U3 a slip in units is by the same factor whichever value is taken as right", async () => {
    await fc.assert(
      fc.property(value, value, (a, b) => suspectedUnitSlip(a, b) === suspectedUnitSlip(b, a)),
    );
  });
});

describe("fits and graphs", () => {
  test("R3 looking for a reading to repeat never fails, even with every reading at one x", async () => {
    const few = fc.integer({ min: 0, max: 2 });
    await fc.assert(
      fc.property(fc.array(fc.record({ x: few, y: few }), { minLength: 5, maxLength: 9 }), (ps) => {
        findOutlier(ps);
        return deletedResiduals(ps).every((r) => !Number.isNaN(r.t));
      }),
    );
  });

  test("G2 the suggested axis has an accepted scale and holds every value", async () => {
    const reading = fc.integer({ min: -1e6, max: 1e6 }).map((n) => n / 1000);
    await fc.assert(
      fc.property(fc.array(reading, { minLength: 1, maxLength: 9 }), (values) => {
        const axis = suggestAxis("l", values, 10);
        expect(acceptedScale(axis.per2cm)).toBe(true);
        expect(axis.start).toBeLessThanOrEqual(Math.min(...values) + 1e-9);
        expect(axisEnd(axis, 10)).toBeGreaterThanOrEqual(Math.max(...values) - 1e-9);
      }),
    );
  });
});
