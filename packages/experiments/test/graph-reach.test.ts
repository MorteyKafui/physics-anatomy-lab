import { GRAPH_RULES, runRules } from "@pa/analysis";
import { describe, expect, test } from "bun:test";

import { MIXTURES_PLOT, mixturesReach, OHMS_LAW_PLOT, ohmsLawReach } from "../src/index";

// A graph read where its line meets an axis must have room for that, so the scale check counts the
// way there as well as the points. Without it a student who scales it as asked is told off for it.

const scale = (
  data: { row: string; x: number; y: number }[],
  sheet: { x: [number, number]; y: [number, number] },
  reach: ReturnType<typeof mixturesReach>,
) =>
  runRules(GRAPH_RULES, {
    sheet: {
      x: { column: "x", per2cm: sheet.x[0], start: sheet.x[1] },
      y: { column: "y", per2cm: sheet.y[0], start: sheet.y[1] },
    },
    symbols: { x: "x", y: "y" },
    data,
    plotted: data,
    line: undefined,
    triangle: undefined,
    reach,
  }).filter((f) => f.rule === "graph-scale-small");

describe("the method of mixtures: V against 1/T, carried back to the V axis", () => {
  // V = m (1/T) − (50 + W) through 1/T = 0.05 to 0.07, with W near 4: it meets the axis at −54.
  const at = (x: number) => 1800 * x - 54;
  const data = [0.052, 0.057, 0.063, 0.069].map((x, i) => ({ row: `r${i}`, x, y: at(x) }));
  const line = { from: { x: 0.052, y: at(0.052) }, to: { x: 0.069, y: at(0.069) } };
  const sheet = { x: [0.01, 0], y: [20, -60] } as { x: [number, number]; y: [number, number] };

  test("reaches x = 0 and the intercept", () => {
    const reach = mixturesReach(line, MIXTURES_PLOT)!;
    expect(reach.x).toEqual([0]);
    expect(reach.y[0]).toBeCloseTo(-54, 6);
  });
  test("so a sheet scaled from zero is not too small, though its points are close together", () => {
    expect(scale(data, sheet, undefined).length).toBeGreaterThan(0);
    expect(scale(data, sheet, mixturesReach(line, MIXTURES_PLOT))).toEqual([]);
  });
  test("any other graph has nothing to reach", () => {
    expect(mixturesReach(line, { x: "T", y: "V" })).toBeUndefined();
  });
});

describe("Ohm's law: I against V, both axes from zero, on to E", () => {
  const line = { from: { x: 1.6, y: 0.9 }, to: { x: 2.4, y: 0.4 } };
  test("reaches the origin and where I = 0", () => {
    const reach = ohmsLawReach(line, OHMS_LAW_PLOT);
    expect(reach.x[0]).toBe(0);
    expect(reach.x[1]).toBeCloseTo(3.04, 6);
    expect(reach.y).toEqual([0]);
  });
  test("with no line yet, only the origin", () => {
    expect(ohmsLawReach(undefined, OHMS_LAW_PLOT)).toEqual({ x: [0], y: [0] });
  });
});
