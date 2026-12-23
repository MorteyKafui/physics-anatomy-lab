import { runRules } from "@pa/analysis";
import { type Attempt, type LabEvent } from "@pa/engine";
import {
  asMixturesReading,
  MIXTURES_ANALYSIS_RULES,
  MIXTURES_PLOT,
  mixturesExpected,
  plotsVAgainstInverseT,
  readBeforePeak,
  type MixturesExamFacts,
  type MixturesReading,
  MIXTURES_PROCEDURE_RULES,
  mixturesReach,
} from "@pa/experiments";

import { handedInWork, mistakes, sharedFacts, written } from "../run-work";
import { mixturesReport } from "./report-content";

/**
 * What the mixtures rubric looks at, from the run as it was handed in. In an exam the coach is
 * off and the help level is "on my own", so the table, graph and answers are the candidate's own.
 */
export function mixturesRun(attempt: Attempt, events: readonly LabEvent[]) {
  const work = handedInWork(attempt, events, { plot: MIXTURES_PLOT, read: "y-axis", spread: "V" });
  const { state, table, columns, units, view, answers } = work;
  const readings = state.readings
    .map(asMixturesReading)
    .filter((r): r is MixturesReading => r !== undefined);
  const early = readBeforePeak.check({ readings });

  const graphFindings = mistakes(work.graphFindings(mixturesReach(view.line, columns)));

  const expected = mixturesExpected(view.triangle, view.line, columns, units, answers);
  const analysis = mistakes(runRules(MIXTURES_ANALYSIS_RULES, { answers, expected }));

  const facts: MixturesExamFacts = {
    ...sharedFacts(work, mixturesReport(attempt, events)),
    covered: readings.length > 0 && readings.every((r) => r.covered),
    stirred: readings.length > 0 && readings.every((r) => r.stirring),
    volumes: new Set(readings.map((r) => r.volume)).size,
    early: early.flatMap((f) => f.rows ?? []).length,
    formulaColumns: table.columns.filter((c) => c.role === "derived").map((c) => c.id),
    rightGraph: plotsVAgainstInverseT(columns),
    graph: graphFindings,
    slope: written(answers.slope),
    intercept: written(answers.intercept),
    W: written(answers.W),
    analysis,
  };
  // Review (FixExperiment board) shows the same run: its answers, what they should be, and
  // the mistakes in how the readings were taken.
  const procedure_ = mistakes(runRules(MIXTURES_PROCEDURE_RULES, { readings }));
  return { facts, answers, expected, procedure: procedure_ };
}

/** What the rubric looks at, from the run as it was handed in. */
export const mixturesExamFacts = (
  attempt: Attempt,
  events: readonly LabEvent[],
): MixturesExamFacts => mixturesRun(attempt, events).facts;
