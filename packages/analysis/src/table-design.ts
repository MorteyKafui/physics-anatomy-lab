import { evaluate, parseFormula, renameSymbol, type FormulaProblem } from "./expression";
import type { Finding } from "./findings";
import { formatDims, parseUnit, sameDimension, unitsOf, type Quantity } from "./quantity";
import { decimalsForResolution, formatSigFigs, parseFigure } from "./sigfigs";
import { repeatsForMean, type TableColumn, type TableView } from "./table";
import { findUnit, fromSI, toSI, UNITS, type QuantityKind } from "./units";

/**
 * A results table as the student designs it (master plan, "Results table: generated or your
 * own"). Every column knows its quantity, unit and role, so the checks can mark a table of the
 * student's own design and the graph can plot any column against any other. Cells keep exactly
 * what was typed, so 0.80 and 0.8 stay different.
 *
 * `toTableView` turns a design and its cells into the view the table rules check.
 */

export type ColumnRole =
  /** A setting the student chose and records: the length l. */
  | "given"
  /** One reading from an instrument. */
  | "measured"
  /** One of several readings of the same thing (t₁, t₂ …); `group` joins them to their mean. */
  | "repeat"
  /** The mean of a group's repeats. */
  | "mean"
  /** Worked out from other columns by `formula`. */
  | "derived"
  /** Free text, never checked. */
  | "notes";

export interface DesignColumn {
  id: string;
  /** As in the heading: "l", "t₁", "T²". */
  symbol: string;
  kind: QuantityKind;
  /** The unit the student chose. Empty means none chosen yet, which the heading check flags. */
  unit: string;
  role: ColumnRole;
  /** For repeats and their mean: the quantity they share ("t"). */
  group?: string;
  /** For a derived column: a formula in the other columns' symbols ("t / 20"). */
  formula?: string;
  /**
   * Least count of the instrument a given, measured or repeat column is read with. `digital`: a
   * display read to its last digit. `readings`: a value written as the difference of that many
   * readings (a rise in temperature is two), whose uncertainties add.
   */
  leastCount?: { value: number; unit: string; digital?: boolean; readings?: number };
  /** What the column is, in the student's words or the experiment's ("repeat 1, 20 swings"). */
  note?: string;
}

export interface TableRow {
  id: string;
  /** Cells as typed, by column id. */
  cells: Record<string, string>;
}

export interface TableDesign {
  columns: DesignColumn[];
  rows: TableRow[];
}

/** A column heading as the guide writes it: quantity over unit ("T²/s²"), or the symbol alone. */
export const heading = (c: Pick<DesignColumn, "symbol" | "unit">) =>
  c.unit ? `${c.symbol}/${c.unit}` : c.symbol;

const numeric = (c: DesignColumn) => c.role !== "notes";

/** The repeats a mean column is the mean of. */
export const repeatsOf = (design: Pick<TableDesign, "columns">, mean: DesignColumn) =>
  design.columns.filter(
    (c) => c.role === "repeat" && c.group !== undefined && c.group === mean.group,
  );

export type FormulaCheck =
  { ok: true } | { ok: false; problem: FormulaProblem; near?: string | undefined };

/** Can this derived column's formula be worked out from the table's other columns? */
export function checkFormula(
  design: Pick<TableDesign, "columns">,
  column: DesignColumn,
): FormulaCheck {
  const known = design.columns.filter((c) => c.id !== column.id && numeric(c)).map((c) => c.symbol);
  const parsed = parseFormula(column.formula ?? "", known);
  return parsed.ok ? { ok: true } : { ok: false, problem: parsed.problem, near: parsed.near };
}

/**
 * A column's value in SI for one row, from the other columns' SI values, as the guide would work
 * it out: a mean from its repeats, a derived column from its formula. Undefined for columns that
 * are read, not worked out.
 */
export function deriveFor(
  design: Pick<TableDesign, "columns">,
  column: DesignColumn,
): ((row: Readonly<Record<string, number>>) => number) | undefined {
  if (column.role === "mean") {
    const ids = repeatsOf(design, column).map((c) => c.id);
    if (ids.length === 0) return undefined;
    return (row) => {
      // The mean of the repeats that were taken, once there are enough to call it one.
      const taken = ids.flatMap((id) => (Number.isFinite(row[id]) ? [row[id]!] : []));
      return taken.length >= repeatsForMean(ids.length)
        ? taken.reduce((sum, v) => sum + v, 0) / taken.length
        : Number.NaN;
    };
  }
  if (column.role !== "derived") return undefined;
  const others = design.columns.filter((c) => c.id !== column.id && numeric(c));
  const parsed = parseFormula(
    column.formula ?? "",
    others.map((c) => c.symbol),
  );
  if (!parsed.ok) return undefined;
  const idOf = new Map(others.map((c) => [c.symbol, c.id]));
  return (row) => {
    const values: Record<string, number> = {};
    for (const symbol of parsed.symbols) values[symbol] = row[idOf.get(symbol)!] ?? Number.NaN;
    return evaluate(parsed.expr, values);
  };
}

/** The table as the rules check it. Notes columns are left out; a mean is the student's own work. */
export function toTableView(design: TableDesign, constants?: Record<string, number>): TableView {
  const columns: TableColumn[] = design.columns.filter(numeric).map((c) => {
    const derive = deriveFor(design, c);
    return {
      id: c.id,
      symbol: c.symbol,
      kind: c.kind,
      unit: c.unit,
      source:
        c.role === "given"
          ? "given"
          : c.role === "measured" || c.role === "repeat"
            ? "measured"
            : "derived",
      ...(c.leastCount ? { leastCount: c.leastCount } : {}),
      ...(c.role === "mean" ? { meanOf: repeatsOf(design, c).map((r) => r.id) } : {}),
      ...(derive ? { derive: (row: Readonly<Record<string, number>>) => derive(row) } : {}),
    };
  });
  return { columns, rows: design.rows, ...(constants ? { constants } : {}) };
}

/**
 * Worked-out cells as the app fills them in at the Auto help level: a mean to one more decimal
 * place than its readings (the WASSCE rule), a derived value to four significant figures, which
 * keeps one figure more than the three the final answer carries. A column can follow from another
 * worked-out one (T² from T) wherever it stands in the table.
 */
export function fillDerived<D extends TableDesign>(design: D): D {
  const worked = design.columns.filter((c) => deriveFor(design, c) !== undefined);
  const rows = design.rows.map((row) => {
    const cells = { ...row.cells };
    // As many passes as there are worked-out columns: enough for the longest chain, whichever way
    // round they stand. A column that needs one not worked out yet stays empty until it is.
    for (const column of worked) cells[column.id] = "";
    for (const column of worked.flatMap(() => worked)) {
      const derive = deriveFor(design, column);
      if (!derive) continue;
      const si: Record<string, number> = {};
      for (const c of design.columns) {
        const figure = parseFigure(cells[c.id] ?? "");
        if (figure && findUnit(c.kind, c.unit)) si[c.id] = toSI(figure.value, c.kind, c.unit);
      }
      const value = derive(si);
      if (!Number.isFinite(value) || !findUnit(column.kind, column.unit)) {
        cells[column.id] = "";
        continue;
      }
      const shown = fromSI(value, column.kind, column.unit);
      if (column.role === "mean") {
        const places = repeatsOf(design, column).map(
          (r) => parseFigure(cells[r.id] ?? "")?.decimals ?? 0,
        );
        cells[column.id] = shown.toFixed(Math.max(...places) + 1);
      } else {
        cells[column.id] = formatSigFigs(shown, 4);
      }
    }
    return { ...row, cells };
  });
  return { ...design, rows };
}

/** Decimal places a reading column should carry, from its instrument's least count. */
export function expectedDecimals(column: DesignColumn): number | undefined {
  if (!column.leastCount) return undefined;
  const from = findUnit(column.kind, column.leastCount.unit);
  const to = findUnit(column.kind, column.unit);
  if (!from || !to) return undefined;
  return decimalsForResolution((column.leastCount.value * from.toSI) / to.toSI);
}

/** A fresh column id that is not in the design yet. */
export function newColumnId(design: Pick<TableDesign, "columns">, base: string): string {
  const slug = base.normalize("NFKD").replace(/[^\w]/g, "") || "c";
  let id = slug;
  for (let n = 2; design.columns.some((c) => c.id === id); n += 1) id = `${slug}${n}`;
  return id;
}

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";
export const subscript = (n: number) =>
  String(n)
    .split("")
    .map((d) => SUBSCRIPTS[Number(d)])
    .join("");

/**
 * Add one more repeat of a reading. A single measured column t becomes t₁ and t₂ with a mean t
 * after them; a group that already has repeats gains the next one (t₃) before its mean.
 */
export function addRepeat(design: TableDesign, columnId: string): TableDesign {
  const column = design.columns.find((c) => c.id === columnId);
  if (!column) return design;
  const columns = [...design.columns];
  if (column.role === "measured") {
    const group = column.symbol;
    const at = columns.indexOf(column);
    const first: DesignColumn = {
      ...column,
      id: newColumnId(design, `${column.id}1`),
      symbol: `${group}${subscript(1)}`,
      role: "repeat",
      group,
    };
    const second: DesignColumn = {
      ...first,
      id: newColumnId({ columns: [...columns, first] }, `${column.id}2`),
      symbol: `${group}${subscript(2)}`,
    };
    // The mean keeps the old column's id and symbol, so formulas that used t still work.
    const mean: DesignColumn = { ...column, role: "mean", group };
    delete mean.leastCount; // a mean is worked out, not read with an instrument
    columns.splice(at, 1, first, second, mean);
    // Readings typed in the single column move to the first repeat.
    const rows = design.rows.map((r) => {
      const cells = { ...r.cells, [first.id]: r.cells[column.id] ?? "" };
      delete cells[column.id];
      return { ...r, cells };
    });
    return { columns, rows };
  }
  const group = column.group;
  if (group === undefined) return design;
  const repeats = columns.filter((c) => c.role === "repeat" && c.group === group);
  const last = repeats.at(-1);
  if (!last) return design;
  const next: DesignColumn = {
    ...last,
    id: newColumnId(design, `${group}${repeats.length + 1}`),
    symbol: `${group}${subscript(repeats.length + 1)}`,
  };
  columns.splice(columns.indexOf(last) + 1, 0, next);
  return { ...design, columns };
}

/**
 * The points a table gives for a graph of one column against another: one per row with both
 * cells readable, in the columns' own units, as the student reads them onto the sheet.
 */
export function pointsFor(
  design: Pick<TableDesign, "rows">,
  x: string,
  y: string,
): { row: string; x: number; y: number }[] {
  return design.rows.flatMap((r) => {
    const fx = parseFigure(r.cells[x] ?? "");
    const fy = parseFigure(r.cells[y] ?? "");
    return fx && fy ? [{ row: r.id, x: fx.value, y: fy.value }] : [];
  });
}

/**
 * The dimension check (master plan, "Formulas, symbols and units"): a formula column whose units
 * do not balance with its heading, such as T = t / 20 headed in m. Only formulas whose columns
 * all have units are judged; a missing unit is the heading check's business.
 */
export function formulaUnitFindings(design: Pick<TableDesign, "columns">): Finding[] {
  return design.columns.flatMap((column): Finding[] => {
    if (column.role !== "derived" || !column.formula || column.unit === "") return [];
    const own = parseUnit(column.unit);
    const gives = formulaDims(design, column);
    if (!own || !gives || sameDimension(gives, own.dims)) return [];
    return [
      {
        rule: "table-formula-units",
        severity: "warning",
        skill: "tabulation",
        key: "table.formulaUnits",
        params: {
          symbol: column.symbol,
          formula: column.formula,
          gives: formatDims(gives) || "no unit",
          unit: column.unit,
        },
        column: column.id,
      },
    ];
  });
}

/** What a formula's units come to, or undefined while it or one of its columns cannot be judged. */
function formulaDims(design: Pick<TableDesign, "columns">, column: DesignColumn) {
  const others = design.columns.filter((c) => c.id !== column.id && c.role !== "notes");
  const symbols: Record<string, Quantity> = {};
  for (const c of others) {
    // A count has no unit; any other column without one cannot be judged yet.
    if (c.unit === "" && c.kind === "count") symbols[c.symbol] = DIMENSIONLESS_QUANTITY;
    const u = c.unit === "" ? undefined : parseUnit(c.unit);
    if (u) symbols[c.symbol] = { value: 1, dims: u.dims };
  }
  const parsed = parseFormula(
    column.formula ?? "",
    others.map((c) => c.symbol),
  );
  if (!parsed.ok || parsed.symbols.some((x) => !(x in symbols))) return undefined;
  return unitsOf(column.formula ?? "", symbols)?.dims;
}

/**
 * The quantity and SI unit a formula column works out in, so a student writing T² need not know
 * that it is in s²: "" for a number with no unit. Undefined while it cannot be told, or when the
 * lab has no name for the quantity.
 */
export function unitOfFormula(
  design: Pick<TableDesign, "columns">,
  column: DesignColumn,
): { kind: QuantityKind; unit: string } | undefined {
  const dims = formulaDims(design, column);
  if (!dims) return undefined;
  if (sameDimension(dims, DIMENSIONLESS_QUANTITY.dims)) return { kind: "count", unit: "" };
  const kinds = Object.keys(UNITS) as QuantityKind[];
  // The quantity the column already has comes first: θ in °C stays a temperature, not a difference.
  for (const kind of [column.kind, ...kinds]) {
    const si = UNITS[kind][0];
    const own = si && si.symbol !== "" ? parseUnit(si.symbol) : undefined;
    if (si && own && sameDimension(own.dims, dims)) return { kind, unit: si.symbol };
  }
  return undefined;
}

/**
 * The table with one of its columns changed. A column that is renamed keeps its place in the
 * formulas that use it, and readings already written change with their unit: 0.400 m becomes
 * 40.0 cm, to the same precision.
 */
export function changeColumn(design: TableDesign, next: DesignColumn): TableDesign {
  const was = design.columns.find((c) => c.id === next.id);
  if (!was) return design;
  const known = design.columns.map((c) => c.symbol);
  const columns = design.columns.map((c) =>
    c.id === next.id
      ? next
      : c.role === "derived" && c.formula && was.symbol !== next.symbol
        ? { ...c, formula: renameSymbol(c.formula, was.symbol, next.symbol, known) }
        : c,
  );
  const a = findUnit(was.kind, was.unit);
  const b = findUnit(next.kind, next.unit);
  if (!a || !b || was.kind !== next.kind || was.unit === next.unit) return { ...design, columns };
  const places = Math.round(Math.log10(b.toSI / a.toSI));
  const rows = design.rows.map((r) => {
    const v = parseFigure(r.cells[next.id] ?? "");
    if (!v) return r;
    const value = fromSI(toSI(v.value, was.kind, was.unit), next.kind, next.unit);
    return {
      ...r,
      cells: { ...r.cells, [next.id]: value.toFixed(Math.max(0, v.decimals + places)) },
    };
  });
  return { ...design, columns, rows };
}

const DIMENSIONLESS_QUANTITY: Quantity = { value: 1, dims: [0, 0, 0, 0, 0] };

/** A unit's size in SI, written out: "1 cm = 0.01 m". Undefined for SI units themselves. */
export function toSIText(kind: QuantityKind, unit: string): string | undefined {
  const u = findUnit(kind, unit);
  const si = UNITS[kind][0];
  if (!u || !si || u.symbol === si.symbol || u.offset) return undefined;
  return `1 ${u.symbol} = ${Number(u.toSI.toPrecision(6))} ${si.symbol}`;
}
