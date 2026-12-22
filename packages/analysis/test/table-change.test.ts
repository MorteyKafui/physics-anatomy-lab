import { describe, expect, test } from "bun:test";

import {
  changeColumn,
  checkFormula,
  fillDerived,
  renameSymbol,
  unitOfFormula,
  type DesignColumn,
  type TableDesign,
} from "../src";

const l: DesignColumn = { id: "l", symbol: "l", kind: "length", unit: "m", role: "given" };
const t: DesignColumn = { id: "t", symbol: "t", kind: "time", unit: "s", role: "measured" };
const T: DesignColumn = {
  id: "T",
  symbol: "T",
  kind: "time",
  unit: "s",
  role: "derived",
  formula: "t / 20",
};
const T2: DesignColumn = {
  id: "T2",
  symbol: "T²",
  kind: "time-squared",
  unit: "s²",
  role: "derived",
  formula: "T²",
};
const table: TableDesign = {
  columns: [l, t, T, T2],
  rows: [
    { id: "a", cells: { l: "0.400", t: "25.4" } },
    { id: "b", cells: { l: "0.85", t: "" } },
    { id: "c", cells: { l: "?", t: "37.0" } },
  ],
};

describe("renaming a symbol in a formula", () => {
  test("changes that symbol alone, as the formula is read", () => {
    const known = ["l", "t", "T"];
    expect(renameSymbol("t / 20", "t", "t₀", known)).toBe("t₀ / 20");
    expect(renameSymbol("sqrt(t) + t", "t", "x", known)).toBe("sqrt(x) + x");
    expect(renameSymbol("lt", "t", "s", known)).toBe("ls");
    expect(renameSymbol("T²", "T", "P", known)).toBe("P²");
    expect(renameSymbol("T²", "T", "P", ["T²", "T"])).toBe("T²");
    expect(renameSymbol("t $ 2", "t", "x", known)).toBe("t $ 2");
  });
});

describe("changing a column", () => {
  test("renamed, it keeps its place in the formulas that use it", () => {
    const next = changeColumn(table, { ...t, symbol: "time" });
    expect(next.columns[2]!.formula).toBe("time / 20");
    expect(checkFormula(next, next.columns[2]!)).toEqual({ ok: true });
    // The same numbers come out.
    expect(fillDerived(next).rows[0]!.cells.T).toBe(fillDerived(table).rows[0]!.cells.T!);
  });

  test("in another unit, its readings change with it, to the same precision", () => {
    const next = changeColumn(table, { ...l, unit: "cm" });
    expect(next.rows.map((r) => r.cells.l)).toEqual(["40.0", "85", "?"]);
    const back = changeColumn(next, l);
    expect(back.rows.map((r) => r.cells.l)).toEqual(["0.400", "0.85", "?"]);
    // Worked columns do not move: T² is still from the same swing.
    expect(next.rows[0]!.cells.t).toBe("25.4");
  });

  test("a different quantity keeps what was written: only the student knows what it means", () => {
    const next = changeColumn(table, { ...l, kind: "time", unit: "s" });
    expect(next.rows[0]!.cells.l).toBe("0.400");
  });

  test("a column that is not there changes nothing", () => {
    expect(changeColumn(table, { ...l, id: "gone" })).toEqual(table);
  });
});

describe("a formula column works wherever it stands", () => {
  test("T² before T, and T before t", () => {
    const backwards = { ...table, columns: [T2, T, l, t] };
    const row = fillDerived(backwards).rows[0]!.cells;
    const forwards = fillDerived(table).rows[0]!.cells;
    expect(row.T).toBe(forwards.T!);
    expect(row.T2).toBe(forwards.T2!);
    expect(row.T2).not.toBe("");
  });

  test("two that need each other stay empty", () => {
    const a = { ...T, id: "a", symbol: "a", formula: "b + 1" };
    const b = { ...T, id: "b", symbol: "b", formula: "a + 1" };
    const row = fillDerived({ columns: [a, b], rows: [{ id: "r", cells: {} }] }).rows[0]!.cells;
    expect(row).toEqual({ a: "", b: "" });
  });

  test("g for every row, headed in m s⁻²", () => {
    const g: DesignColumn = {
      id: "g",
      symbol: "g",
      kind: "acceleration",
      unit: "m s⁻²",
      role: "derived",
      formula: "4 π² l / T²",
    };
    const row = fillDerived({ ...table, columns: [...table.columns, g] }).rows[0]!.cells;
    const T_ = 25.4 / 20;
    expect(Number(row.g)).toBeCloseTo((4 * Math.PI ** 2 * 0.4) / T_ ** 2, 1);
  });
});

describe("the unit a formula works out in", () => {
  const of = (formula: string, column: Partial<DesignColumn> = {}) =>
    unitOfFormula(table, { ...T2, id: "new", symbol: "q", unit: "", formula, ...column });

  test("is found from the columns it uses", () => {
    expect(of("t / 20")).toEqual({ kind: "time", unit: "s" });
    expect(of("T²", { symbol: "q" })).toEqual({ kind: "time-squared", unit: "s²" });
    expect(of("l / l")).toEqual({ kind: "count", unit: "" });
    expect(of("4 π² l / T²")).toEqual({ kind: "acceleration", unit: "m s⁻²" });
    expect(of("2 l", { kind: "length" })).toEqual({ kind: "length", unit: "m" });
  });

  test("is left to the student when it cannot be told", () => {
    expect(of("")).toBeUndefined();
    expect(of("t +")).toBeUndefined();
    expect(of("z / 2")).toBeUndefined();
    expect(of("t + l")).toBeUndefined();
  });
});
