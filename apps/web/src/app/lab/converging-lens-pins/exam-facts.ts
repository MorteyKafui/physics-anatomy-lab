import { runRules } from "@pa/analysis";
import { replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  asPinsReading,
  eyeOffAxis,
  parallaxStillThere,
  PINS_ANALYSIS_RULES,
  PINS_PLOT,
  pinsBenchProjection,
  pinsExpected,
  plotsXyAgainstXPlusY,
  tipsOffAxis,
  type PinsExamFacts,
  type PinsReading,
  PINS_PROCEDURE_RULES,
} from "@pa/experiments";

import { handedInWork, mistakes, sharedFacts, written } from "../run-work";
import { lensPinsReport } from "./report-content";

/**
 * What the two-pin rubric looks at, from the run as it was handed in. In an exam the coach is off
 * and the help level is "on my own", so the table, graph and answers are the candidate's own.
 */
export function pinsRun(attempt: Attempt, events: readonly LabEvent[]) {
  const work = handedInWork(attempt, events, { plot: PINS_PLOT, spread: "x" });
  const { state, table, columns, units, view, answers } = work;
  const bench = replay(pinsBenchProjection, attempt, events);
  const readings = state.readings
    .map(asPinsReading)
    .filter((r): r is PinsReading => r !== undefined);
  const procedure = { readings };
  const left = parallaxStillThere.check(procedure);

  const graphFindings = mistakes(work.graphFindings());

  const expected = pinsExpected(view.triangle, columns, units, answers);
  const analysis = mistakes(runRules(PINS_ANALYSIS_RULES, { answers, expected }));

  // The tips as the bench stands, and in every reading taken.
  const benchTips = Math.abs(bench.objectTip) < 0.0005 && Math.abs(bench.pinTip) < 0.0005;

  const facts: PinsExamFacts = {
    ...sharedFacts(work, lensPinsReport(attempt, events)),
    tipsLevel: benchTips && tipsOffAxis.check(procedure).length === 0,
    eyeOnAxis: eyeOffAxis.check(procedure).length === 0,
    distances: new Set(readings.map((r) => r.x)).size,
    parallaxLeft: left.flatMap((f) => f.rows ?? []).length,
    formulaColumns: table.columns.filter((c) => c.role === "derived").map((c) => c.id),
    rightGraph: plotsXyAgainstXPlusY(columns),
    graph: graphFindings,
    slope: written(answers.slope),
    f: written(answers.f),
    analysis,
  };
  // Review (FixExperiment board) shows the same run: its answers, what they should be, and
  // the mistakes in how the readings were taken.
  const procedure_ = mistakes(runRules(PINS_PROCEDURE_RULES, procedure));
  return { facts, answers, expected, procedure: procedure_ };
}

/** What the rubric looks at, from the run as it was handed in. */
export const pinsExamFacts = (attempt: Attempt, events: readonly LabEvent[]): PinsExamFacts =>
  pinsRun(attempt, events).facts;
