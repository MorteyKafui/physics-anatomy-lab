import { runRules } from "@pa/analysis";
import { eventsOnBenchTime, replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  asOhmsLawReading,
  benchProjection,
  keyIntervalsAt,
  keyLeftClosed,
  netsOf,
  OHMS_LAW_ANALYSIS_RULES,
  OHMS_LAW_PLOT,
  ohmsLawExpected,
  plotsIAgainstV,
  wiredRight,
  type OhmsLawExamFacts,
  type OhmsLawReading,
  PROCEDURE_RULES,
  ohmsLawReach,
} from "@pa/experiments";

import { handedInWork, mistakes, sharedFacts, written } from "../run-work";
import { ohmsLawReport } from "./report-content";

/**
 * What the Ohm's law rubric looks at, from the run as it was handed in. In an exam the coach is
 * off and the help level is "on my own", so the table, graph and answers are the candidate's own.
 */
export function ohmsLawRun(attempt: Attempt, events: readonly LabEvent[]) {
  const work = handedInWork(attempt, events, { plot: OHMS_LAW_PLOT, read: true, spread: "PJ" });
  const { state, table, columns, units, view, answers } = work;
  // On the bench clock, so a pause is not counted as time with the key closed.
  const onBench = eventsOnBenchTime(attempt, events);
  const bench = replay(benchProjection, attempt, onBench);
  const net = netsOf(bench.leads);
  const readings = state.readings
    .map(asOhmsLawReading)
    .filter((r): r is OhmsLawReading => r !== undefined);

  const graphFindings = mistakes(work.graphFindings(ohmsLawReach(view.line, columns)));

  const expected = ohmsLawExpected(view.triangle, view.line, columns, units, answers);
  const analysis = mistakes(runRules(OHMS_LAW_ANALYSIS_RULES, { answers, expected }));

  const last = onBench.at(-1)?.at ?? attempt.createdAt;

  const facts: OhmsLawExamFacts = {
    ...sharedFacts(work, ohmsLawReport(attempt, events)),
    wired: wiredRight(bench.leads),
    voltmeterAcross: net("V+") === net("cell+") && net("V-") === net("cell-"),
    positions: new Set(readings.map((r) => r.pj).filter((pj) => pj > 0)).size,
    noContact: readings.some((r) => r.pj === 0),
    keyOpened:
      keyLeftClosed.check({
        world: bench.world,
        keyIntervals: keyIntervalsAt(bench, last),
        scrapes: bench.scrapes,
      }).length === 0,
    meanColumns: table.columns.filter((c) => c.role === "mean").map((c) => c.id),
    iAgainstV: plotsIAgainstV(columns),
    graph: graphFindings,
    slope: written(answers.slope),
    E: written(answers.E),
    r: written(answers.r),
    analysis,
  };
  // Review (FixExperiment board) shows the same run: its answers, what they should be, and
  // the mistakes in how the readings were taken.
  const procedure_ = mistakes(
    runRules(PROCEDURE_RULES, {
      world: bench.world,
      keyIntervals: keyIntervalsAt(bench, last),
      scrapes: bench.scrapes,
    }),
  );
  return { facts, answers, expected, procedure: procedure_ };
}

/** What the rubric looks at, from the run as it was handed in. */
export const ohmsLawExamFacts = (attempt: Attempt, events: readonly LabEvent[]): OhmsLawExamFacts =>
  ohmsLawRun(attempt, events).facts;
