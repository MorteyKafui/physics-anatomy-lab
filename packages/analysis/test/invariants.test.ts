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
 * `test.failing` marks a rule that is false today: it holds the counterexample. These five touch
 * how a student's work is judged, so they wait for the physics reviewer (AGENTS.md, rule 1).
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

  test.failing("F2 the lab's own answer has the figures the lab asks for", () => {
    // Copper's specific heat capacity to three figures is 390, read as two: "too few".
    expect(own(390.2).sigFigs).toBe("ok");
  });

  test.failing("F3 rounding is the same either side of zero", () => {
    // 4150 rounds to 4200, but −4150 to −4100.
    expect(toSigFigs(-4150, 2)).toBe(-toSigFigs(4150, 2));
  });
});

describe("quoted uncertainties", () => {
  test("Q1 the lab's own uncertainty is within its own factor of two", async () => {
    await fc.assert(fc.property(value, (u) => quoted(u).uncertainty && quoted(u).decimals));
  });

  test.failing("Q2 0.196 is quoted as the lab would accept it", () => {
    // It is written 0.20: two figures, though it no longer starts with a 1.
    expect(quoted(0.196).figures).toBe(true);
  });

  test.failing("Q3 23 is quoted as the lab would accept it", () => {
    // It is written 20, whose 0 is counted as a second figure.
    expect(quoted(23).figures).toBe(true);
  });
});

describe("units", () => {
  const offered = Object.values(UNITS).flat();
  const agrees = (u: (typeof offered)[number]) =>
    Math.abs((parseUnit(u.symbol)?.value ?? 0) / u.toSI - 1) < 1e-9;

  test("U1 a unit a column offers is the same size in a formula, but for four", () => {
    expect(offered.filter((u) => !agrees(u)).map((u) => u.symbol)).toEqual([
      "ml",
      "l",
      "kHz",
      "mN",
    ]);
  });

  test.failing("U2 every unit a column offers can be read in a formula", () => {
    // ml, l and kHz are not known, and mN is read as a metre newton.
    expect(offered.every(agrees)).toBe(true);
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
