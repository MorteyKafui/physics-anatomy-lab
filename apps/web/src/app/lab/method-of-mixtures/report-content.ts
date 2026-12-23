"use client";

import { readingUncertainty, readingDecimals, runRules, type Finding } from "@pa/analysis";
import { replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  asMixturesReading,
  methodOfMixtures,
  MIXTURES_ANALYSIS_RULES,
  MIXTURES_GRAPH_RULES,
  MIXTURES_PLOT,
  MIXTURES_THERMOMETER,
  mixturesExpected,
  mixturesProjection,
  mixturesSheet,
  plotsVAgainstInverseT,
  slopeOf,
  type MixturesReading,
  MIXTURES_PROCEDURE_RULES,
  mixturesReach,
} from "@pa/experiments";
import { MEASURING_CYLINDER } from "@pa/instruments";
import { t } from "@pa/i18n";
import "@pa/i18n/method-of-mixtures-pages";

import type { ReportContent } from "../report/content";
import { answerText, latestReadings } from "../report/shared";
import { finishReport, lines, startReport } from "../report/write";
import { quoteWithUncertainty } from "../uncertainty-format";

/**
 * The method of mixtures: its report (master plan, "Lab report"), in the WASSCE or university
 * format, generated from the attempt's events as the other labs' are. Every number comes from the
 * run's own readings, the apparatus and the analysis packages (AGENTS.md rule 1).
 */

const E = methodOfMixtures;
import { mixturesApparatus } from "./apparatus";

const P = "experiments.method-of-mixtures";
const R = `${P}.report`;

const EARLY = "mixtures-read-before-peak";
const UNSTIRRED = "mixtures-not-stirred";
const UNCOVERED = "mixtures-not-covered";
const SLOW = "mixtures-slow-pour";
const THERMOMETER_ANGLE = "mixtures-thermometer-at-angle";
const CYLINDER_ANGLE = "mixtures-cylinder-at-angle";
const deg = (c: number) => c.toFixed(1);

/** The whole mixtures report for one run. Pure. */
export function mixturesReport(attempt: Attempt, events: readonly LabEvent[]): ReportContent {
  const start = startReport(attempt, events, {
    id: E.id,
    version: E.version,
    plot: MIXTURES_PLOT,
    read: "y-axis",
    spread: "V",
  });
  const { state, columns, symbol, units, view, answers } = start;
  const bench = replay(mixturesProjection, attempt, events);

  const readings = state.readings
    .map(asMixturesReading)
    .filter((r): r is MixturesReading => r !== undefined);
  const vs = [...new Set(readings.map((r) => r.volume))].sort((a, b) => a - b);
  const repeated = vs.some((v) => readings.filter((r) => r.volume === v).length >= 2);
  const riseAt = (v: number) => {
    const r = readings.findLast((x) => x.volume === v)!;
    return r.highest - r.start;
  };
  const last = readings.at(-1);

  const rightGraph = plotsVAgainstInverseT(columns);
  const slopeUnit = rightGraph ? "cm³ °C" : `${units.y} ${units.x}⁻¹`.trim();
  const expected = mixturesExpected(view.triangle, view.line, columns, units, answers);

  // The figures: the calorimeter as it was last used, and the graph as it was drawn.
  const benchCaption = t(`${R}.benchCaption`);
  const water = last ? last.cold + last.hot : (bench.cold ?? 0);
  const benchScene = start.benchScene(benchCaption, {
    legend: (["C", "L", "T", "S"] as const).map((letter) => ({
      letter: t(`${R}.letter.${letter}`),
      name: t(`${R}.legend.${letter}`),
    })),
    values: last
      ? [
          t(`${R}.values.bench`, {
            v: last.volume,
            hot: E.hot.volume,
            highest: deg(last.highest),
          }),
        ]
      : [],
    drawing: {
      kind: "calorimeter",
      water,
      covered: last?.covered ?? bench.covered,
      stirring: last?.stirring ?? bench.stirring,
      thermometer: last?.highest ?? E.room,
    },
  });

  // The result: what the student wrote, or what was worked out for them at Auto.
  const s = view.triangle && slopeOf(view.triangle, units);
  const slopeText = answerText(answers.slope, expected.slope, slopeUnit);
  const interceptText = answerText(answers.intercept, expected.intercept, "cm³");
  const wText = answerText(answers.W, expected.W, "cm³");
  const calculation =
    view.triangle && s
      ? lines(
          t(`${R}.calcSlope`, {
            rise: s.rise.toFixed(readingDecimals(view.sheet.y)),
            run: s.run.toFixed(readingDecimals(view.sheet.x)),
            yu: units.y,
            xu: units.x,
            slope: slopeText ?? "",
          }),
          rightGraph && interceptText && t(`${R}.calcIntercept`, { intercept: interceptText }),
          rightGraph &&
            interceptText &&
            wText &&
            t(`${R}.calcW`, { intercept: interceptText, W: wText }),
        )
      : "";

  // Mistakes: what is still wrong in the work now, beside the coach's history.
  // The readings the table uses: one taken again counts in place of the one before it.
  const judged = latestReadings(readings, (r) => r.volume, start.room);
  // How each reading was taken is kept with it, so a mistake put right before the reading is not in
  // the result, and one the coach never saw is.
  const taken = runRules(MIXTURES_PROCEDURE_RULES, { readings: judged });
  const raised = new Set(taken.map((x) => x.rule));
  const graphFindings = start.graphMistakes(
    MIXTURES_GRAPH_RULES,
    mixturesReach(view.line, columns),
  );
  const analysisFindings = start.judgesAnalysis
    ? runRules(MIXTURES_ANALYSIS_RULES, { answers, expected })
    : [];
  const open: Finding[] = [
    ...taken,
    ...start.tableFindings(),
    ...graphFindings,
    ...analysisFindings,
  ];

  const any = readings.length > 0;
  const precautions = lines(
    !raised.has(UNCOVERED) && t(`${R}.precaution.lid`),
    !raised.has(UNSTIRRED) && any && t(`${R}.precaution.stir`),
    !raised.has(SLOW) && any && t(`${R}.precaution.quick`),
    !raised.has(EARLY) && any && t(`${R}.precaution.highest`),
    !raised.has(THERMOMETER_ANGLE) && any && t(`${R}.precaution.thermometerEye`),
    !raised.has(CYLINDER_ANGLE) && t(`${R}.precaution.cylinderEye`),
    repeated && t(`${R}.precaution.repeat`),
  );

  // The heat lost while the thermometer catches up, at the first volume read, from the model.
  const sheet = mixturesSheet();
  const first = sheet.points.find((p) => p.volume === vs[0]) ?? sheet.points[0]!;
  const sources = lines(
    raised.has(EARLY) && t(`${R}.source.early`),
    raised.has(UNSTIRRED) && t(`${R}.source.unstirred`),
    raised.has(UNCOVERED) && t(`${R}.source.uncovered`),
    raised.has(SLOW) && t(`${R}.source.slow`),
    raised.has(THERMOMETER_ANGLE) && t(`${R}.source.thermometerAngle`),
    raised.has(CYLINDER_ANGLE) && t(`${R}.source.cylinderAngle`),
    t(`${R}.source.leastCount`, {
      celsius: MIXTURES_THERMOMETER.resolution,
      cm3: MEASURING_CYLINDER.resolution,
    }),
    t(`${R}.source.loss`, { celsius: (first.ideal - first.rise).toFixed(1), v: first.volume }),
  );

  const observations = !any
    ? ""
    : lines(
        t(readings.length === 1 ? `${R}.observations.one` : `${R}.observations.readings`, {
          n: readings.length,
          celsius: MIXTURES_THERMOMETER.resolution,
        }),
        vs.length > 1 &&
          t(`${R}.observations.trend`, {
            vmin: vs[0]!,
            vmax: vs.at(-1)!,
            tmax: deg(riseAt(vs[0]!)),
            tmin: deg(riseAt(vs.at(-1)!)),
          }),
        t(`${R}.observations.peak`),
      );

  const method = lines(
    state.completed.includes("build") && t(`${R}.method.setUp`),
    vs.length > 0 && t(`${R}.method.readings`, { min: vs[0]!, max: vs.at(-1)! }),
    repeated && t(`${R}.method.repeat`),
    state.completed.includes("plot") &&
      (rightGraph
        ? t(`${R}.method.analyse`)
        : t(`${R}.method.analyseOther`, { y: symbol(columns.y), x: symbol(columns.x) })),
  );

  const apparatus = lines(...mixturesApparatus());

  // The university format's uncertainty working (docs/content/uncertainty-brief.md, decision 7):
  // the slope and where the line meets the V axis by least squares, and W = −(intercept) − V₀ with
  // the hot water's own reading on the cylinder added as the worst case. The calorimeter's W is
  // not known in advance, so there is no accepted value to agree with.
  const { university } = start;
  const fit = start.fit(rightGraph);
  const quote = quoteWithUncertainty;
  const hot = readingUncertainty(MEASURING_CYLINDER.resolution, "scale");
  const byLine =
    fit && quote(-fit.intercept - methodOfMixtures.hot.volume, fit.interceptError + hot);
  const wQuoted = byLine && `${byLine} cm³`;
  const uncertaintyWorking =
    university && fit && byLine
      ? lines(
          t("report.gen.uncertainty.rules"),
          t("report.gen.uncertainty.slope", {
            slope: quote(fit.slope, fit.slopeError),
            unit: "cm³ °C",
            percent: ((100 * fit.slopeError) / Math.abs(fit.slope)).toFixed(2),
          }),
          t("experiments.method-of-mixtures.report.uncertainty.intercept", {
            a: quote(fit.intercept, fit.interceptError),
          }),
          t("experiments.method-of-mixtures.report.uncertainty.W", {
            W: byLine,
            hot: hot.toFixed(1),
          }),
        )
      : "";

  const conclusion = rightGraph && wText ? t(`${R}.conclusion`, { W: wText }) : "";
  return finishReport(attempt, events, start, {
    rightGraph,
    bench: benchScene,
    open,
    graphFindings,
    results: wText ? [{ symbol: "W", text: wText, quoted: wQuoted }] : [],
    sections: {
      apparatus,
      method,
      observations,
      calculation,
      uncertaintyWorking,
      precautions,
      sources,
      conclusion,
    },
  });
}
