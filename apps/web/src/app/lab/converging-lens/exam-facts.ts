import { axisEnd, divisionsOf, runRules } from "@pa/analysis";
import { type Attempt, type LabEvent } from "@pa/engine";
import {
  asLensReading,
  blurredImage,
  LENS_ANALYSIS_RULES,
  LENS_PLOT,
  lensExpected,
  notCoaxial,
  plotsInverseVAgainstInverseU,
  readFromEdge,
  type LensExamFacts,
  type LensReading,
  LENS_PROCEDURE_RULES,
} from "@pa/experiments";

import { lineAcrossAxes } from "../graph-sheet";
import { handedInWork, mistakes, sharedFacts, written } from "../run-work";
import { convergingLensReport } from "./report-content";

/**
 * What the converging lens rubric looks at, from the run as it was handed in. In an exam the
 * coach is off and the help level is "on my own", so the table, graph and answers are the
 * candidate's own.
 */
export function lensRun(attempt: Attempt, events: readonly LabEvent[]) {
  const work = handedInWork(attempt, events, { plot: LENS_PLOT, read: "both-axes", spread: "u" });
  const { state, table, columns, units, view, answers } = work;
  const readings = state.readings
    .map(asLensReading)
    .filter((r): r is LensReading => r !== undefined);
  const procedure = { readings, noImageAt: [] };
  const blurred = blurredImage.check(procedure);

  const rightGraph = plotsInverseVAgainstInverseU(columns);
  const across = view.line && rightGraph ? lineAcrossAxes(view.line) : undefined;
  const graphFindings = mistakes(
    work.graphFindings({
      x: [0, ...(across ? [across.to.x] : [])],
      y: [0, ...(across ? [across.from.y] : [])],
    }),
  );
  // Each intercept can be read only if it falls on the sheet as the candidate scaled it.
  const onAxis = (v: number, axis: "x" | "y") =>
    v >= view.sheet[axis].start && v <= axisEnd(view.sheet[axis], divisionsOf(view.sheet)[axis]);
  const intercepts = across
    ? Number(onAxis(across.from.y, "y")) + Number(onAxis(across.to.x, "x"))
    : 0;

  const expected = lensExpected(view.line, columns, units, answers);
  const analysis = mistakes(runRules(LENS_ANALYSIS_RULES, { answers, expected }));

  const facts: LensExamFacts = {
    ...sharedFacts(work, convergingLensReport(attempt, events)),
    coaxial: notCoaxial.check(procedure).length === 0,
    centreMarks: readFromEdge.check(procedure).length === 0,
    distances: new Set(readings.map((r) => r.u)).size,
    blurred: blurred.flatMap((f) => f.rows ?? []).length,
    reciprocalColumns: table.columns.filter((c) => c.role === "derived").map((c) => c.id),
    rightGraph,
    intercepts,
    graph: graphFindings,
    m1: written(answers.m1),
    m2: written(answers.m2),
    f: written(answers.f),
    analysis,
  };
  // Review (FixExperiment board) shows the same run: its answers, what they should be, and
  // the mistakes in how the readings were taken.
  const procedure_ = mistakes(runRules(LENS_PROCEDURE_RULES, procedure));
  return { facts, answers, expected, procedure: procedure_ };
}

/** What the rubric looks at, from the run as it was handed in. */
export const lensExamFacts = (attempt: Attempt, events: readonly LabEvent[]): LensExamFacts =>
  lensRun(attempt, events).facts;
