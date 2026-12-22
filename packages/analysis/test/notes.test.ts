import { describe, expect, test } from "bun:test";

import {
  fitLine,
  furthestPoint,
  leastCertain,
  slipInSlope,
  squareOf,
  tableUncertainties,
  type TableDesign,
} from "../src/index";

const line = (xs: number[], m: number, c = 0) => xs.map((x) => ({ x, y: m * x + c }));

describe("the point furthest from the line", () => {
  test("one point raised is found, counted in small squares, and worth taking again", () => {
    const points = line([1, 2, 3, 4, 5], 2);
    points[2]!.y += 1; // the middle point: the line rises by a fifth of it and does not turn
    const far = furthestPoint(points, 0.1)!;
    expect(far.index).toBe(2);
    expect(far.squares).toBeCloseTo(8, 9);
    expect(far.again).toBe(true);
  });

  test("a point below the line counts as negative", () => {
    const points = line([1, 2, 3, 4, 5], 2);
    points[2]!.y -= 1;
    expect(furthestPoint(points, 0.1)!.squares).toBeCloseTo(-8, 9);
  });

  test("less than a small square, or no more than the reading allows, is not worth repeating", () => {
    const points = line([1, 2, 3, 4, 5], 2);
    points[2]!.y += 1;
    expect(furthestPoint(points, 1)!.again).toBe(false);
    // ± 0.5 in y and ± 0.3 in x, on a slope of 2: 1.1 up or down, 11 small squares.
    const us = points.map(() => ({ x: 0.3, y: 0.5 }));
    const far = furthestPoint(points, 0.1, us)!;
    expect(far.allowed).toBeCloseTo(11, 0);
    expect(far.again).toBe(false);
  });

  test("two points, or one x, say nothing", () => {
    expect(furthestPoint(line([1, 2], 2), 0.1)).toBeUndefined();
    expect(furthestPoint(line([1, 1, 1], 2), 0.1)).toBeUndefined();
  });
});

describe("what a slip of one small square does to the slope", () => {
  const xs = [0.4, 0.55, 0.7, 0.85, 1];
  test("is the most that moving any one point really does", () => {
    const points = line(xs, 4);
    const square = 0.05;
    const slope = fitLine(points).slope;
    const moved = points.map((_, i) => {
      const slipped = points.map((p, j) => (i === j ? { ...p, y: p.y + square } : p));
      return (100 * Math.abs(fitLine(slipped).slope - slope)) / slope;
    });
    expect(slipInSlope(points, square)).toBeCloseTo(Math.max(...moved), 9);
  });

  test("halves when the points are spread twice as far", () => {
    const near = slipInSlope(line(xs, 4), 0.05)!;
    const far = slipInSlope(
      line(
        xs.map((x) => 2 * x),
        4,
      ),
      0.05,
    )!;
    expect(near / far).toBeCloseTo(2, 9);
  });

  test("says nothing of two points or a level line", () => {
    expect(slipInSlope(line([1, 2], 3), 0.1)).toBeUndefined();
    expect(slipInSlope(line([1, 2, 3], 0, 5), 0.1)).toBeUndefined();
  });
});

test("a small square is a tenth of what 2 cm stands for", () => {
  expect(squareOf({ column: "T2", per2cm: 0.5, start: 0 })).toBeCloseTo(0.05, 12);
});

describe("the least certain reading", () => {
  const design: TableDesign = {
    columns: [
      {
        id: "l",
        symbol: "l",
        kind: "length",
        unit: "m",
        role: "given",
        leastCount: { value: 0.1, unit: "cm" },
      },
      {
        id: "t",
        symbol: "t",
        kind: "time",
        unit: "s",
        role: "measured",
        leastCount: { value: 0.01, unit: "s", digital: true },
      },
      { id: "T2", symbol: "T²", kind: "time-squared", unit: "s²", role: "derived", formula: "t²" },
    ],
    rows: [
      { id: "a", cells: { l: "0.400", t: "28.38", T2: "805.4" } },
      { id: "b", cells: { l: "1.000", t: "43.46", T2: "1889" } },
    ],
  };

  test("is the largest percentage among the readings, never a worked-out column", () => {
    const worst = leastCertain(design, tableUncertainties(design))!;
    // ± 0.05 cm in 40.0 cm.
    expect(worst.column.id).toBe("l");
    expect(worst.row).toBe("a");
    expect(worst.text).toBe("0.400");
    expect(worst.percent).toBeCloseTo(0.125, 9);
  });

  test("leaves out a temperature in °C, whose percentage means nothing", () => {
    const hot: TableDesign = {
      columns: [
        {
          id: "theta",
          symbol: "θ",
          kind: "temperature",
          unit: "°C",
          role: "measured",
          leastCount: { value: 0.1, unit: "°C" },
        },
      ],
      rows: [{ id: "a", cells: { theta: "1.0" } }],
    };
    expect(leastCertain(hot, tableUncertainties(hot))).toBeUndefined();
  });
});
