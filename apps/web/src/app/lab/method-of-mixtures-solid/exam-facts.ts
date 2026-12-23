import { runRules } from "@pa/analysis";
import { replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  asSolidReading,
  plotsThetaAgainstT,
  SOLID_ANALYSIS_RULES,
  SOLID_PLOT,
  solidExpected,
  solidProjection,
  solidReadBeforePeak,
  solidSlowTransfer,
  solidSplashed,
  solidWaterCarried,
  tabulatedRun,
  type SolidExamFacts,
  type SolidReading,
  SOLID_PROCEDURE_RULES,
} from "@pa/experiments";

import { handedInWork, mistakes, sharedFacts, written } from "../run-work";
import { solidReport } from "./report-content";

/**
 * What the hot-solid rubric looks at, from the run as it was handed in. In an exam the coach is
 * off and the help level is "on my own", so the table, graph and answers are the candidate's own.
 */
export function solidRun(attempt: Attempt, events: readonly LabEvent[]) {
  const work = handedInWork(attempt, events, { plot: SOLID_PLOT, read: "points" });
  const { state, columns, view, answers } = work;
  const bench = replay(solidProjection, attempt, events);
  const readings = state.readings
    .map(asSolidReading)
    .filter((r): r is SolidReading => r !== undefined);
  const run = tabulatedRun(readings);
  const handedIn = run ? [run] : [];
  const transfer = [solidSlowTransfer, solidWaterCarried, solidSplashed].filter(
    (rule) => rule.check({ readings: handedIn }).length > 0,
  ).length;

  const graphFindings = mistakes(work.graphFindings());

  const expected = solidExpected(view.plotted, columns, run, answers);
  const analysis = mistakes(runRules(SOLID_ANALYSIS_RULES, { answers, expected }));

  const facts: SolidExamFacts = {
    ...sharedFacts(work, solidReport(attempt, events)),
    covered: run?.covered ?? false,
    stirred: run?.stirring ?? false,
    weighed: Object.keys(run ? { solid: 1, empty: 1, filled: 1 } : bench.weighed).length,
    transfer,
    minutes: run ? run.series.length - 1 : 0,
    pastHighest:
      run !== undefined && solidReadBeforePeak.check({ readings: handedIn }).length === 0,
    rightGraph: plotsThetaAgainstT(columns),
    graph: graphFindings,
    T: written(answers.T),
    c: written(answers.c),
    analysis,
  };
  // Review (FixExperiment board) shows the same run: its answers, what they should be, and
  // the mistakes in how the readings were taken.
  const procedure_ = mistakes(runRules(SOLID_PROCEDURE_RULES, { readings: handedIn }));
  return { facts, answers, expected, procedure: procedure_ };
}

/** What the rubric looks at, from the run as it was handed in. */
export const solidExamFacts = (attempt: Attempt, events: readonly LabEvent[]): SolidExamFacts =>
  solidRun(attempt, events).facts;
