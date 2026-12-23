import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import {
  addRepeat,
  fillDerived,
  fitLine,
  formatSigFigs,
  parseFigure,
  parseTable,
  plotMiss,
  runRules,
  scalesAround,
  fromMm,
  startsFor,
  TABLE_RULES,
  toTableView,
  type DesignColumn,
  type Sheet,
  type TableDesign,
} from "../src";

/**
 * Each bug found in this package, as the general rule it broke (docs/explanation/past-bugs.md).
 * Every test here was seen to fail with its bug put back.
 */

const scale = fc.integer({ min: 0, max: 8 }).map((i) => scalesAround(1, 9)[i]!);

describe("graphs", () => {
  test("an axis never offers one starting value twice", async () => {
    // 3 × 0.2 is 0.6000000000000001: beside a start of 0.6 it was a second option with one key.
    await fc.assert(
      fc.property(scale, fc.integer({ min: 0, max: 60 }), fc.nat(9), (per2cm, tenths, more) => {
        const start = Number(((tenths * per2cm) / 10).toPrecision(10));
        const { starts } = startsFor({ column: "l", start, per2cm }, start + (more * per2cm) / 10);
        expect(new Set(starts.map((v) => v.toFixed(8))).size).toBe(starts.length);
        expect(starts).toContain(start);
        expect(starts).toEqual([...starts].sort((a, b) => a - b));
      }),
    );
  });

  test("a cross half a small square from its place is never called misplotted", async () => {
    // That is as near as the sheet's 1 mm steps may let a pencil go; rounding made it too far.
    const mm = fc.integer({ min: 1, max: 190 });
    const way = fc.constantFrom([1, 0], [-1, 0], [0, 1], [0, -1]);
    await fc.assert(
      fc.property(scale, scale, mm, mm, way, (px, py, x, y, [dx, dy]) => {
        const sheet: Sheet = {
          x: { column: "x", start: 0.4, per2cm: px },
          y: { column: "y", start: 0, per2cm: py },
        };
        const at = (a: number, b: number) => ({ x: fromMm(sheet.x, a), y: fromMm(sheet.y, b) });
        expect(plotMiss(sheet, at(x + dx!, y + dy!), at(x, y))).toBeUndefined();
        expect(plotMiss(sheet, at(x + 2 * dx!, y + 2 * dy!), at(x, y))).toBeDefined();
      }),
    );
  });
});

describe("significant figures", () => {
  test("a value that rounds up to a power of ten keeps the figures asked for", async () => {
    // 9.996 to three figures was written 10.00, which has four.
    await fc.assert(
      fc.property(
        fc.integer({ min: -3, max: 2 }),
        fc.integer({ min: 2, max: 5 }),
        fc.double({ min: 0.51, max: 0.99, noNaN: true }),
        (tens, n, short) => {
          const ten = 10 ** tens;
          const written = formatSigFigs(ten - (1 - short) * ten * 10 ** -n, n);
          expect(Number(written)).toBeCloseTo(ten, 9);
          const figure = parseFigure(written)!;
          // "100" could have one, two or three figures.
          if (!figure.ambiguousTrailingZeros) expect(figure.sigFigs).toBe(n);
          else expect(written).toHaveLength(tens + 1);
        },
      ),
    );
  });
});

describe("fits", () => {
  test("r² is from 0 to 1 however small or large the values", async () => {
    // At 10⁻¹⁶² the squares underflow, and r² came out above 1.
    const tiny = fc
      .tuple(fc.integer({ min: 1, max: 999 }), fc.integer({ min: -163, max: 100 }))
      .map(([m, e]) => m * 10 ** e);
    await fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.integer({ min: 0, max: 20 }), tiny), { minLength: 3, maxLength: 8 }),
        (l) => {
          fc.pre(new Set(l.map(([x]) => x)).size > 1);
          const { r2 } = fitLine(l.map(([x, y]) => ({ x, y })));
          return r2 >= 0 && r2 <= 1;
        },
      ),
      { numRuns: 3000 },
    );
  });
});

describe("repeats", () => {
  const l: DesignColumn = { id: "l", symbol: "l", kind: "length", unit: "m", role: "given" };
  const t: DesignColumn = { id: "t", symbol: "t", kind: "time", unit: "s", role: "measured" };
  let design: TableDesign = { columns: [l, t], rows: [] };
  design = addRepeat(addRepeat(design, "t"), "t1");
  const repeats = design.columns.filter((c) => c.role === "repeat").map((c) => c.id);
  const mean = design.columns.find((c) => c.role === "mean")!.id;

  test("a mean is of the repeats taken, whichever they are, and is never then marked wrong", async () => {
    // One length timed three times left every other length without a mean or a finished row.
    const time = fc.option(fc.integer({ min: 2000, max: 4000 }), { nil: undefined });
    await fc.assert(
      fc.property(fc.array(fc.tuple(time, time, time), { minLength: 1, maxLength: 5 }), (times) => {
        const filled = fillDerived({
          ...design,
          rows: times.map((row, i) => ({
            id: `r${i}`,
            cells: {
              l: (0.4 + i / 10).toFixed(3),
              ...Object.fromEntries(
                row.map((v, k) => [repeats[k]!, v === undefined ? "" : (v / 100).toFixed(2)]),
              ),
            },
          })),
        });
        const parsed = parseTable(toTableView(filled));
        const finished = new Set(parsed.completeRows.map((r) => r.id));
        times.forEach((row, i) => {
          const taken = row.filter((v) => v !== undefined);
          const cells: Record<string, string> = filled.rows[i]!.cells;
          const cell = cells[mean] ?? "";
          expect(finished.has(`r${i}`)).toBe(taken.length >= 2);
          if (taken.length < 2) expect(cell).toBe("");
          else
            expect(Number(cell)).toBeCloseTo(
              taken.reduce((a, b) => a + b, 0) / taken.length / 100,
              2,
            );
        });
        const found = runRules(TABLE_RULES, { table: parsed }).map((f) => f.rule);
        expect(found).not.toContain("table-derived-arithmetic");
        expect(found).not.toContain("table-mean-decimals");
      }),
    );
  });
});
