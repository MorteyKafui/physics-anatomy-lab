import { describe, expect, test } from "bun:test";

import {
  addRepeat,
  fillDerived,
  parseTable,
  runRules,
  TABLE_RULES,
  toTableView,
  type DesignColumn,
  type TableDesign,
} from "../src";

// One setting read more often than the rest widens the table. The others keep their means, and
// their rows stay finished: nobody has to time every length five times because one was.

const l: DesignColumn = { id: "l", symbol: "l", kind: "length", unit: "m", role: "given" };
const t: DesignColumn = { id: "t", symbol: "t", kind: "time", unit: "s", role: "measured" };
const table = (rows: Record<string, string>[]): TableDesign => {
  let design: TableDesign = { columns: [l, t], rows: [] };
  design = addRepeat(design, "t");
  design = addRepeat(design, "t1");
  const [t1, t2, t3] = design.columns.filter((c) => c.role === "repeat").map((c) => c.id);
  return {
    ...design,
    rows: rows.map((r, i) => ({
      id: `r${i}`,
      cells: { l: r.l!, [t1!]: r.a ?? "", [t2!]: r.b ?? "", [t3!]: r.c ?? "" },
    })),
  };
};
const mean = (d: TableDesign) => d.columns.find((c) => c.role === "mean")!.id;

describe("repeats taken more often at one setting", () => {
  const design = fillDerived(
    table([
      { l: "0.600", a: "31.00", b: "31.10" },
      { l: "0.800", a: "38.00", b: "36.00", c: "35.90" },
      { l: "1.000", a: "40.10" },
    ]),
  );
  const means = design.rows.map((r) => r.cells[mean(design)]);

  test("a mean is of the repeats that were taken, once there are two", () => {
    expect(means).toEqual(["31.050", "36.633", ""]);
  });

  test("a row with a mean is finished; one reading of three is not", () => {
    const { completeRows } = parseTable(toTableView(design));
    expect(completeRows.map((r) => r.id)).toEqual(["r0", "r1"]);
  });

  test("the checks find nothing wrong with such a mean, and find a wrong one", () => {
    const rules = (d: TableDesign) =>
      runRules(TABLE_RULES, { table: parseTable(toTableView(d)) }).map((f) => f.rule);
    expect(rules(design)).not.toContain("table-derived-arithmetic");
    expect(rules(design)).not.toContain("table-mean-decimals");
    const wrong = {
      ...design,
      rows: design.rows.map((r) =>
        r.id === "r0" ? { ...r, cells: { ...r.cells, [mean(design)]: "20.7" } } : r,
      ),
    };
    expect(rules(wrong)).toContain("table-derived-arithmetic");
    expect(rules(wrong)).toContain("table-mean-decimals");
  });
});
