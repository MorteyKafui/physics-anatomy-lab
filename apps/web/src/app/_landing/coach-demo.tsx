import { meanDecimals, parseTable, type TableColumn } from "@pa/analysis";
import { benchPeriod, simplePendulum } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/landing";

import { CoachStage } from "./coach-stage";

const G = 9.81;
const { swings, stopwatch } = simplePendulum;
/** Decimal places the stopwatch reads to (0.01 s: 2). */
const PLACES = Math.round(-Math.log10(stopwatch.resolution));

const COLUMNS: TableColumn[] = [
  { id: "l", symbol: "l", kind: "length", unit: "m", source: "given" },
  ...(["t1", "t2"] as const).map((id): TableColumn => ({
    id,
    symbol: id === "t1" ? "t₁" : "t₂",
    kind: "time",
    unit: "s",
    source: "measured",
    leastCount: { value: stopwatch.resolution, unit: "s", digital: true },
  })),
  { id: "t", symbol: "t", kind: "time", unit: "s", source: "derived", meanOf: ["t1", "t2"] },
];

/** One row as a student would time it: the stopwatch's reading of 20 swings, twice. */
function timed(length: number) {
  const reading = (swings * benchPeriod(G, length)).toFixed(PLACES);
  return { length, reading, mean: Number(reading).toFixed(PLACES + 1) };
}

/**
 * The coach demo's table and the coach's words (landing page brief, decision 4). The times come
 * from the pendulum's exact period; the student writes the 0.800 m row's mean with as many places
 * as the readings, and the lab's own tabulation rule (packages/analysis) finds it, so the toast
 * says what the lab says.
 */
export function coachDemo() {
  const rows = [timed(0.9), timed(0.8)];
  const slip = rows[1]!.reading;
  const table = parseTable({
    columns: COLUMNS,
    rows: rows.map((r, i) => ({
      id: `r${i + 1}`,
      cells: {
        l: r.length.toFixed(3),
        t1: r.reading,
        t2: r.reading,
        t: i === 1 ? slip : r.mean,
      },
    })),
  });
  const [finding] = meanDecimals.check({ table });
  if (!finding) throw new Error("The coach demo's slip must be one the lab catches");
  const params = { ...finding.params, row: 2 };
  return {
    rows: rows.map((r) => ({
      l: r.length.toFixed(3),
      reading: r.reading,
      t: r.mean,
      T: (Number(r.mean) / swings).toFixed(PLACES + 1),
    })),
    slip,
    fixed: rows[1]!.mean,
    title: t("table.meanDecimals.title", params),
    detail: t("table.meanDecimals.detail"),
  };
}

/**
 * "Caught the moment it happens" (Main.dc.html): the lab's table as a stageshow product shot
 * (coach-stage.tsx). The student writes a mean with too few places, the coach's note opens on
 * that cell, the student adds the place and T follows. Every value comes from coachDemo().
 */
export function CoachDemo() {
  const demo = coachDemo();
  return (
    <div
      className="min-w-0 flex-[1_1_600px]"
      role="img"
      aria-label={t("landing.coach.figure", { slip: demo.slip, fixed: demo.fixed })}
    >
      <CoachStage
        data={{
          window: t("landing.coach.window"),
          record: t("landing.coach.record"),
          rows: demo.rows,
          slip: demo.slip,
          fixed: demo.fixed,
          title: demo.title,
          detail: demo.detail,
          heads: { l: "l/m", t: "t/s", T: "T/s" },
        }}
      />
    </div>
  );
}
