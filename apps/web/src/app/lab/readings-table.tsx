"use client";

import { decimalsForResolution } from "@pa/analysis";
import { simplePendulum, type PendulumReading } from "@pa/experiments";
import { t } from "@pa/i18n";

/** Timings to the stopwatch's least count. */
const PLACES = decimalsForResolution(simplePendulum.stopwatch.resolution);

/**
 * The readings as they are taken, from the first one: one row per length, a column for each
 * timing, as the results table will have them. It opens while measuring, so the student sees the
 * table fill and knows what is still to time.
 */
export function ReadingsTable({
  readings,
  timings,
}: {
  readings: readonly PendulumReading[];
  /** How many timings the plan asks for at each length. */
  timings: number;
}) {
  const lengths = [...new Set(readings.map((r) => r.l))];
  const most = Math.max(timings, ...lengths.map((l) => readings.filter((r) => r.l === l).length));
  return (
    <table className="w-full border-collapse font-mono text-sm" data-readings-table>
      <caption className="pb-1.5 text-left font-sans text-xs text-muted-foreground">
        {t("lab.readout.tableCaption")}
      </caption>
      <thead>
        <tr className="text-left text-muted-foreground">
          <th scope="col" className="border border-border px-2 py-1 font-normal">
            l / m
          </th>
          {Array.from({ length: most }, (_, k) => (
            <th key={k} scope="col" className="border border-border px-2 py-1 font-normal">
              t<sub>{k + 1}</sub> / s
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {lengths.map((l) => {
          const times = readings.filter((r) => r.l === l);
          return (
            <tr key={l}>
              <th scope="row" className="border border-border px-2 py-1 text-left font-normal">
                {l.toFixed(3)}
              </th>
              {Array.from({ length: most }, (_, k) => (
                <td key={k} className="border border-border px-2 py-1">
                  {times[k] ? times[k].t.toFixed(PLACES) : ""}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
