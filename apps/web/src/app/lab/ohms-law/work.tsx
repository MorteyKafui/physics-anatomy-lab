"use client";

// Tabulate, Plot and Analyse for Ohm's law. Loaded the first time one of those steps shows, so the
// lab's first screen does not download the graph and analysis code (the lab's JavaScript budget).

import { xIntercept } from "@pa/analysis";
import {
  OHMS_LAW_ANALYSIS_RULES,
  OHMS_LAW_INSTRUMENTS,
  OHMS_LAW_PLOT,
  OHMS_LAW_ROWS,
  OHMS_LAW_STANDARD_TABLE,
  OHMS_LAW_TEMPLATES,
  ohmsLawExpected,
  ohmsLawReadingsIntoTable,
  plotsIAgainstV,
  slopeOf,
  typedQuantity,
  type OhmsLawReading,
  ohmsLawReach,
} from "@pa/experiments";
import { t } from "@pa/i18n";

import { useGraph } from "../graph-sheet";
import { labWork, LineUncertainty, WorkDesk, WorkFinish } from "../lab-work";
import * as rules from "../marking-rules";
import type { AttemptHandle } from "../use-attempt";
import type { Lab, levelsOf } from "../use-lab";

const P = "experiments.ohms-law";

/** What the work steps need from the lab. */
export interface OhmsLawWorkProps {
  lab: Lab;
  handle: AttemptHandle;
  levels: ReturnType<typeof levelsOf>;
  readings: OhmsLawReading[];
  readingText: (r: OhmsLawReading) => string;
}

function useOhmsLawWork({ lab, handle, levels, readings }: OhmsLawWorkProps) {
  // The table: PJ, I and V as read. The graph: I against V. The analysis: the slope from the
  // triangle, E where the line meets the V axis, and r.
  return labWork(lab, handle, useGraph(handle), rules, levels, {
    plot: OHMS_LAW_PLOT,
    // The range the student chooses is PJ's, which the question sets; V follows from it.
    spread: "PJ",
    fill: (table, newRowId) => ohmsLawReadingsIntoTable(table, readings, newRowId),
    readAt: true,
    // Both axes start from zero, and the line runs on to meet the V axis at E.
    reach: ohmsLawReach,
    expected: (view, columns, units) =>
      ohmsLawExpected(view.triangle, view.line, columns, units, lab.answers),
    analysisRules: OHMS_LAW_ANALYSIS_RULES,
  });
}

/** The table, the graph sheet or the analysis, for the step the student is at. */
export function OhmsLawWork(props: OhmsLawWorkProps) {
  const { lab, readings, readingText } = props;
  const work = useOhmsLawWork(props);
  const { units, answerLine, fit } = work;
  const slope = work.view.triangle && slopeOf(work.view.triangle, units);
  const slopeUsed = slope && (typedQuantity(lab.answers.slope, slope.slope) ?? slope.slope);
  // E and r from the least-squares line with their uncertainties: E's where the line meets the V
  // axis, r's the same percentage as the slope's.
  const lineUncertainty = (() => {
    if (!fit || !(fit.slope < 0)) return undefined;
    const e = xIntercept(fit);
    const r = -1 / fit.slope;
    const rPercent = (100 * fit.slopeError) / Math.abs(fit.slope);
    return {
      slope: fit.slopeError,
      E: { worked: e.error, percent: (100 * e.error) / Math.abs(e.value) },
      r: { worked: (r * rPercent) / 100, percent: rPercent },
    };
  })();
  return (
    <WorkDesk
      lab={lab}
      work={work}
      cards={lab.cards(lab.advice)}
      spec={{
        standard: OHMS_LAW_STANDARD_TABLE,
        templates: OHMS_LAW_TEMPLATES,
        defaultTemplate: "two-repeats",
        instruments: OHMS_LAW_INSTRUMENTS,
        defaultKind: "current",
        rowsNeeded: Math.max(OHMS_LAW_ROWS, new Set(readings.map((r) => r.pj)).size),
        readingsSummary: readings.length ? readings.map(readingText).join(" · ") : undefined,
      }}
      notReady={slope ? undefined : t("lab.analyse.needTriangle")}
    >
      {slope &&
        answerLine(
          "slope",
          `${units.y} ${units.x}⁻¹`,
          t(`${P}.analyse.slopeLead`, {
            rise: slope.rise.toFixed(2),
            run: slope.run.toFixed(2),
            yu: units.y,
            xu: units.x,
          }),
        )}
      {plotsIAgainstV(work.columns) ? (
        <>
          {answerLine("E", units.x, t(`${P}.analyse.eLead`))}
          {answerLine(
            "r",
            "Ω",
            t(`${P}.analyse.rLead`, {
              slope: slopeUsed ? slopeUsed.value.toPrecision(3) : "slope",
            }),
          )}
          {lineUncertainty && (
            <LineUncertainty
              slope={lineUncertainty.slope}
              quotes={[
                { symbol: "E", unit: units.x, ...lineUncertainty.E },
                { symbol: "r", unit: "Ω", ...lineUncertainty.r },
              ]}
            />
          )}
        </>
      ) : (
        <p className="font-sans text-sm text-soft">{t(`${P}.analyse.otherGraph`, work.symbols)}</p>
      )}
    </WorkDesk>
  );
}

/** The button that finishes Tabulate, Plot or Analyse, after the coach has had its say. */
export function OhmsLawWorkFinish(props: OhmsLawWorkProps) {
  return <WorkFinish work={useOhmsLawWork(props)} />;
}
