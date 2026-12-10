import {
  addRepeat,
  decimalsForResolution,
  type DesignColumn,
  type TableDesign,
} from "@pa/analysis";
import type { Json, LabEvent, NewEvent, Projection } from "@pa/engine";
import { METRE_RULE } from "@pa/instruments";

import { checkScenario } from "./pendulum-scenarios";
import { simplePendulum } from "./simple-pendulum";

/**
 * Lengths and the results table for the simple pendulum (steps 5 and 6). The student times the
 * pendulum at several lengths, twice each, and tabulates l against the timings, the mean, the
 * period T = t / 20 and T², which is what the graph of T² against l needs.
 */

/**
 * The lengths the bench can be set to: 0.400 m to 1.000 m, to the metre rule's least count
 * (0.1 cm). `step` is the coarse step of the quick buttons.
 */
export const LENGTHS = {
  min: 0.4,
  max: 1.0,
  step: 0.05,
  leastCount: METRE_RULE.resolution / 100,
} as const;

const onStep = (l: number) =>
  l >= LENGTHS.min - 1e-9 &&
  l <= LENGTHS.max + 1e-9 &&
  Math.abs(l / LENGTHS.leastCount - Math.round(l / LENGTHS.leastCount)) < 1e-6;

/** A length as the bench can take it: within the range, to the metre rule's least count. */
export const snapLength = (l: number) =>
  Number(
    (
      Math.round(Math.min(LENGTHS.max, Math.max(LENGTHS.min, l)) / LENGTHS.leastCount) *
      LENGTHS.leastCount
    ).toFixed(3),
  );

/** The length the bench is set to, rebuilt from events. Starts at the mockup's 0.800 m. */
export const lengthProjection: Projection<number> = {
  initial: () => simplePendulum.length,
  apply(length, e: LabEvent) {
    // A what-if attempt starts at its scenario's length, which may lie between the bench's steps.
    if (e.kind === "scenario.set") {
      const s = checkScenario(e.data);
      return s ? Number(s.length.toFixed(3)) : length;
    }
    if (e.kind !== "pendulum.set-length") return length;
    const l = (e.data as Record<string, Json> | null)?.length;
    return typeof l === "number" && onStep(l) ? Number(l.toFixed(3)) : length;
  },
};

/** The event for setting a new length, or undefined if it is not one the bench allows. */
export function setLength(current: number, length: number): NewEvent | undefined {
  const l = Number(length.toFixed(3));
  if (!onStep(l) || l === current) return undefined;
  return { kind: "pendulum.set-length", data: { length: l } };
}

/** One step longer or shorter, within the bench's range. */
export const stepLength = (current: number, direction: 1 | -1) =>
  Number(
    Math.min(LENGTHS.max, Math.max(LENGTHS.min, current + direction * LENGTHS.step)).toFixed(3),
  );

/** A reading as Measure records it. Older readings, from before lengths could change, are 0.800 m. */
export interface PendulumReading {
  id: string;
  t: number;
  l: number;
}

export function asReading(r: { id: string; data: Json }): PendulumReading | undefined {
  const d = (r.data ?? {}) as Record<string, Json>;
  if (typeof d.t !== "number") return undefined;
  return { id: r.id, t: d.t, l: typeof d.l === "number" ? d.l : simplePendulum.length };
}

/** Timings are written to the stopwatch's least count (digital, 0.01 s: two decimal places). */
const TIME_PLACES = decimalsForResolution(simplePendulum.stopwatch.resolution);

// The columns the pendulum table is built from. Lengths are read on a metre rule to 0.1 cm,
// timings on the 0.01 s stopwatch (ADR 0035).
const lengthColumn: DesignColumn = {
  id: "l",
  symbol: "l",
  kind: "length",
  unit: "m",
  role: "given",
  leastCount: { value: METRE_RULE.resolution, unit: METRE_RULE.unit },
};
const timingColumn: DesignColumn = {
  id: "t",
  symbol: "t",
  kind: "time",
  unit: "s",
  role: "measured",
  leastCount: {
    value: simplePendulum.stopwatch.resolution,
    unit: simplePendulum.stopwatch.unit,
    digital: true,
  },
};
const periodColumn: DesignColumn = {
  id: "T",
  symbol: "T",
  kind: "time",
  unit: "s",
  role: "derived",
  formula: `t / ${simplePendulum.swings}`,
};
const periodSquaredColumn: DesignColumn = {
  id: "T2",
  symbol: "T²",
  kind: "time-squared",
  unit: "s²",
  role: "derived",
  formula: "T²",
};

const withRepeats = (n: number): DesignColumn[] => {
  let design: TableDesign = {
    columns: [lengthColumn, timingColumn, periodColumn, periodSquaredColumn],
    rows: [],
  };
  if (n >= 2) design = addRepeat(design, "t");
  for (let k = 3; k <= n; k += 1) design = addRepeat(design, "t1");
  return design.columns;
};

/** Templates the student can start from and then adjust (master plan, "Template"). */
export const PENDULUM_TEMPLATES = {
  single: withRepeats(1),
  "two-repeats": withRepeats(2),
  "three-repeats": withRepeats(3),
} as const;
export type PendulumTemplate = keyof typeof PENDULUM_TEMPLATES;

/** The standard WASSCE table: l, two timings of 20 oscillations, their mean, T and T². */
export const PENDULUM_STANDARD_TABLE: readonly DesignColumn[] = PENDULUM_TEMPLATES["two-repeats"];

/**
 * The instrument a column of each quantity is read with on this bench, for columns the student
 * adds: lengths on the metre rule, times on the stopwatch.
 */
export const PENDULUM_INSTRUMENTS: Partial<
  Record<DesignColumn["kind"], NonNullable<DesignColumn["leastCount"]>>
> = {
  length: { value: METRE_RULE.resolution, unit: METRE_RULE.unit },
  time: {
    value: simplePendulum.stopwatch.resolution,
    unit: simplePendulum.stopwatch.unit,
    digital: true,
  },
};

/** What the graph plots: T² against l. */
export const PENDULUM_PLOT = { x: "l", y: "T2" } as const;

/** WASSCE tables ask for at least five sets of readings, so a new table starts with five rows. */
export const STARTING_ROWS = 5;

/**
 * The student's readings laid into the table, one row per length in the order measured, the
 * timings in the repeat columns (or the single timing column). The app offers this at the Auto
 * help level only: elsewhere, writing the reading down is the skill (master plan).
 */
export function readingsIntoTable(
  design: TableDesign,
  readings: readonly PendulumReading[],
  newRowId: () => string,
): { row: string; column: string; value: string }[] {
  const lengthCol = design.columns.find((c) => c.kind === "length" && c.role === "given");
  const timeCols = design.columns.filter(
    (c) => c.kind === "time" && (c.role === "repeat" || c.role === "measured"),
  );
  if (!lengthCol || timeCols.length === 0) return [];
  const byLength = new Map<number, number[]>();
  for (const r of readings) byLength.set(r.l, [...(byLength.get(r.l) ?? []), r.t]);

  const toUnit = lengthCol.unit === "cm" ? 100 : lengthCol.unit === "mm" ? 1000 : 1;
  const lengthPlaces = lengthCol.unit === "cm" ? 1 : lengthCol.unit === "mm" ? 0 : 3;
  const out: { row: string; column: string; value: string }[] = [];
  let i = 0;
  for (const [l, times] of byLength) {
    const row = design.rows[i]?.id ?? newRowId();
    i += 1;
    out.push({ row, column: lengthCol.id, value: (l * toUnit).toFixed(lengthPlaces) });
    // With fewer repeat columns than timings, the latest timings are kept (tableForReadings
    // widens the table so this does not happen).
    times.slice(-timeCols.length).forEach((t, k) => {
      out.push({ row, column: timeCols[k]!.id, value: t.toFixed(TIME_PLACES) });
    });
  }
  return out;
}

/**
 * The readings the coach asks for, as the WASSCE question sets them: five lengths spread across
 * the bench's range, each timed twice.
 */
export const READING_PLAN = {
  lengths: [0, 1, 2, 3, 4].map((i) =>
    Number((LENGTHS.min + ((LENGTHS.max - LENGTHS.min) * i) / 4).toFixed(3)),
  ),
  timings: 2,
} as const;

const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const timedAt = (readings: readonly PendulumReading[], l: number) =>
  readings.filter((r) => same(r.l, l)).length;

/**
 * The next reading the coach names ("set l to 0.550 m, timing 1"): the length the bench is at if
 * the plan still wants it, otherwise the nearest plan length not yet timed twice. Undefined once
 * every planned length has its timings.
 */
export function nextReading(
  readings: readonly PendulumReading[],
  current: number,
): { length: number; timing: number } | undefined {
  const open = READING_PLAN.lengths.filter((l) => timedAt(readings, l) < READING_PLAN.timings);
  if (open.length === 0) return undefined;
  const length =
    open.find((l) => same(l, current)) ??
    [...open].sort((a, b) => Math.abs(a - current) - Math.abs(b - current))[0]!;
  return { length, timing: timedAt(readings, length) + 1 };
}

/** True when two or more readings were all taken at one length: a graph needs several. */
export const allAtOneLength = (readings: readonly PendulumReading[]) =>
  readings.length >= 2 && readings.every((r) => same(r.l, readings[0]!.l));

/**
 * The table with room for every timing: when one length was timed more often than the table has
 * repeat columns, more repeats are added, so no reading is left out. The same table if it has room.
 */
export function tableForReadings<T extends TableDesign>(
  design: T,
  readings: readonly PendulumReading[],
): T {
  const most = Math.max(
    0,
    ...[...new Set(readings.map((r) => r.l))].map((l) => timedAt(readings, l)),
  );
  let out: T = design;
  for (let guard = 0; guard < 10; guard++) {
    const cols = out.columns.filter(
      (c) => c.kind === "time" && (c.role === "repeat" || c.role === "measured"),
    );
    if (cols.length >= most || cols.length === 0) break;
    out = { ...out, ...addRepeat(out, cols.at(-1)!.id) } as T;
  }
  return out;
}
