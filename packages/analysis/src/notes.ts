import { fitLine, type Point } from "./fit";
import type { Sheet } from "./graph";
import { parseFigure } from "./sigfigs";
import type { DesignColumn, TableDesign } from "./table-design";

/**
 * What a student's own readings say about their work, for the Your notes step (ADR 0059): how far
 * the worst point is off the line, how well the points are spread, and which reading was the least
 * certain. Distances are in small squares of the student's own graph paper, which they can count.
 */

/** Small squares in 2 cm of WAEC graph paper: 2 mm each. */
const SQUARES_PER_2CM = 10;

/** What one small square stands for on an axis. */
export const squareOf = (axis: Sheet["y"]) => axis.per2cm / SQUARES_PER_2CM;

export interface FurthestPoint {
  /** Index in the points given. */
  index: number;
  /** How far it is above (+) or below (−) the best line, in small squares. */
  squares: number;
  /** What its reading's own uncertainty allows, in small squares; undefined if it is not known. */
  allowed: number | undefined;
  /** It is a small square or more off the line, and further than careful reading allows. */
  again: boolean;
}

/**
 * The point furthest from the least-squares line through all of them. Needs at least three points
 * and two different x values: a line through two points misses neither.
 */
export function furthestPoint(
  points: readonly Point[],
  square: number,
  uncertainties: readonly ({ x?: number; y?: number } | undefined)[] = [],
): FurthestPoint | undefined {
  if (points.length < 3 || new Set(points.map((p) => p.x)).size < 2 || !(square > 0))
    return undefined;
  const fit = fitLine(points);
  const off = points.map((p) => p.y - (fit.slope * p.x + fit.intercept));
  const index = off.reduce((far, r, i) => (Math.abs(r) > Math.abs(off[far]!) ? i : far), 0);
  const u = uncertainties[index];
  // Across the paper an uncertainty in x moves the point up or down the line by the slope.
  const allowed =
    u && (u.x !== undefined || u.y !== undefined)
      ? ((u.y ?? 0) + Math.abs(fit.slope) * (u.x ?? 0)) / square
      : undefined;
  const squares = off[index]! / square;
  return {
    index,
    squares,
    allowed,
    again: Math.abs(squares) >= 1 && Math.abs(squares) > (allowed ?? 0),
  };
}

/**
 * How much one cross put a small square too high or low can change the slope, in per cent: the
 * most any one of the points could. Spreading the same points over twice the distance halves it.
 */
export function slipInSlope(points: readonly Point[], square: number): number | undefined {
  if (points.length < 3 || new Set(points.map((p) => p.x)).size < 2) return undefined;
  const fit = fitLine(points);
  if (fit.slope === 0) return undefined;
  const mean = fit.centroid.x;
  const sxx = points.reduce((sum, p) => sum + (p.x - mean) ** 2, 0);
  const furthest = Math.max(...points.map((p) => Math.abs(p.x - mean)));
  return (100 * square * furthest) / sxx / Math.abs(fit.slope);
}

export interface LeastCertain {
  column: DesignColumn;
  row: string;
  /** The reading as the table has it. */
  text: string;
  /** Its uncertainty in the column's unit, and as a percentage of it. */
  uncertainty: number;
  percent: number;
}

/**
 * The reading with the largest percentage uncertainty, among the readings themselves and their
 * means: never a worked-out column, whose uncertainty comes from them. A temperature on a scale
 * whose zero is not zero heat (°C) has no meaningful percentage, so only a rise counts.
 */
export function leastCertain(
  design: TableDesign,
  uncertainties: ReadonlyMap<string, Readonly<Record<string, number>>>,
): LeastCertain | undefined {
  let worst: LeastCertain | undefined;
  for (const row of design.rows) {
    for (const column of design.columns) {
      if (column.role === "derived" || column.role === "notes" || column.kind === "temperature")
        continue;
      const uncertainty = uncertainties.get(row.id)?.[column.id];
      const text = (row.cells[column.id] ?? "").trim();
      const value = parseFigure(text)?.value;
      if (uncertainty === undefined || !(uncertainty > 0) || !value) continue;
      const percent = (100 * uncertainty) / Math.abs(value);
      if (!worst || percent > worst.percent)
        worst = { column, row: row.id, text, uncertainty, percent };
    }
  }
  return worst;
}
