"use client";

import { readingDecimals, runRules, type Finding } from "@pa/analysis";
import { replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  asPinsReading,
  convergingLens,
  lensPins,
  noParallaxStretch,
  PINS_ANALYSIS_RULES,
  PINS_GRAPH_RULES,
  PINS_PLOT,
  pinsBenchProjection,
  pinsExpected,
  pinsView,
  plotsXyAgainstXPlusY,
  slopeOf,
  type PinsReading,
  PINS_PROCEDURE_RULES,
} from "@pa/experiments";
import { METRE_RULE } from "@pa/instruments";
import { t } from "@pa/i18n";
import "@pa/i18n/converging-lens-pages";

import type { ReportContent } from "../report/content";
import { answerText, latestReadings } from "../report/shared";
import { quoteWithUncertainty } from "../uncertainty-format";
import { finishReport, lines, startReport } from "../report/write";

/**
 * The converging lens with two pins: its report (master plan, "Lab report"), in the WASSCE or
 * university format, generated from the attempt's events as the other labs' are. Every number
 * comes from the run's own readings, the apparatus and the analysis packages (AGENTS.md rule 1).
 */

const E = lensPins;
import { pinsApparatus } from "./apparatus";

const P = "experiments.converging-lens-pins";
const R = `${P}.report`;

const EYE_OFF = "pins-eye-off-axis";
const TIPS_OFF = "pins-tips-off-axis";
const PARALLAX_LEFT = "pins-parallax-left";
const FROM_EDGE = "pins-read-from-edge";
const cm = (m: number) => (m * 100).toFixed(1);

/** The whole two-pin report for one run. Pure. */
export function lensPinsReport(attempt: Attempt, events: readonly LabEvent[]): ReportContent {
  const start = startReport(attempt, events, {
    id: E.id,
    version: E.version,
    plot: PINS_PLOT,
    spread: "x",
  });
  const { state, columns, symbol, units, view, answers } = start;
  const bench = replay(pinsBenchProjection, attempt, events);
  const world = bench.world;

  const readings = state.readings
    .map(asPinsReading)
    .filter((r): r is PinsReading => r !== undefined);
  const xs = [...new Set(readings.map((r) => r.x))].sort((a, b) => a - b);
  const repeated = xs.some((x) => readings.filter((r) => r.x === x).length >= 2);
  const yAt = (x: number) => readings.find((r) => r.x === x)!.y;

  const slopeUnit = units.x || "cm";
  const expected = pinsExpected(view.triangle, columns, units, answers);
  const rightGraph = plotsXyAgainstXPlusY(columns);

  // The figures: the bench as it was left, and the graph as it was drawn.
  const look = pinsView(world, bench);
  const clear = look.kind === "image" && look.clear;
  const benchCaption = t(clear ? `${R}.benchCaption` : `${R}.benchCaptionAsLeft`);
  const benchScene = start.benchScene(benchCaption, {
    legend: (["P1", "L", "P2"] as const).map((letter) => ({
      letter: t(`${R}.letter.${letter}`),
      name: t(`${R}.legend.${letter}`),
    })),
    values: [
      t(`${R}.values.bench`, { x: cm(bench.lens - bench.object), y: cm(bench.pin - bench.lens) }),
    ],
    drawing: {
      kind: "pins",
      object: bench.object,
      lens: bench.lens,
      pin: bench.pin,
      image: look.kind === "image" ? { at: look.at, magnification: look.magnification } : undefined,
    },
  });

  // The result: what the student wrote, or what was worked out for them at Auto.
  const s = view.triangle && slopeOf(view.triangle, units);
  const slopeText = answerText(answers.slope, expected.slope, slopeUnit);
  const fText = answerText(answers.f, expected.f, slopeUnit);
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
          rightGraph && fText && t(`${R}.calcF`, { f: fText }),
        )
      : "";

  // Mistakes: what is still wrong in the work now, beside the coach's history.
  // The readings the table uses: one taken again counts in place of the one before it.
  const judged = latestReadings(readings, (r) => r.x, start.room);
  // How each reading was taken is kept with it, so a mistake put right before the reading is not in
  // the result, and one the coach never saw is.
  const taken = runRules(PINS_PROCEDURE_RULES, { readings: judged });
  const raised = new Set(taken.map((x) => x.rule));
  const graphFindings = start.graphMistakes(PINS_GRAPH_RULES);
  const analysisFindings = start.judgesAnalysis
    ? runRules(PINS_ANALYSIS_RULES, { answers, expected })
    : [];
  const open: Finding[] = [
    ...taken,
    ...start.tableFindings(),
    ...graphFindings,
    ...analysisFindings,
  ];

  const precautions = lines(
    !raised.has(TIPS_OFF) && t(`${R}.precaution.tips`),
    !raised.has(EYE_OFF) && readings.length > 0 && t(`${R}.precaution.eye`),
    !raised.has(PARALLAX_LEFT) && readings.length > 0 && t(`${R}.precaution.parallax`),
    !raised.has(FROM_EDGE) && readings.length > 0 && t(`${R}.precaution.centre`),
    t(`${R}.precaution.clean`),
    repeated && t(`${R}.precaution.repeat`),
  );

  // How far the search pin can move with the tips still seeming together, at the first x read.
  const stretch = xs.length ? noParallaxStretch(world, xs[0]! / 100) : undefined;
  const sources = lines(
    raised.has(EYE_OFF) && t(`${R}.source.eyeOff`),
    raised.has(TIPS_OFF) && t(`${R}.source.tipsOff`),
    raised.has(PARALLAX_LEFT) && t(`${R}.source.parallaxLeft`),
    raised.has(FROM_EDGE) && t(`${R}.source.fromEdge`, { cm: cm(convergingLens.holderHalfWidth) }),
    t(`${R}.source.leastCount`, { cm: METRE_RULE.resolution }),
    stretch &&
      t(`${R}.source.stretch`, {
        range: ((stretch.to - stretch.from) * 100).toFixed(1),
        x: xs[0]!.toFixed(1),
      }),
    t(`${R}.source.aberration`),
  );

  const observations =
    readings.length === 0
      ? ""
      : lines(
          t(readings.length === 1 ? `${R}.observations.one` : `${R}.observations.readings`, {
            n: readings.length,
            cm: METRE_RULE.resolution,
          }),
          xs.length > 1 &&
            t(`${R}.observations.trend`, {
              xmin: xs[0]!.toFixed(1),
              xmax: xs.at(-1)!.toFixed(1),
              ymax: yAt(xs[0]!).toFixed(1),
              ymin: yAt(xs.at(-1)!).toFixed(1),
            }),
          t(`${R}.observations.image`),
        );

  const method = lines(
    state.completed.includes("build") && t(`${R}.method.setUp`),
    xs.length > 0 &&
      t(`${R}.method.readings`, { min: xs[0]!.toFixed(1), max: xs.at(-1)!.toFixed(1) }),
    repeated && t(`${R}.method.repeat`),
    state.completed.includes("plot") &&
      (rightGraph
        ? t(`${R}.method.analyse`)
        : t(`${R}.method.analyseOther`, { y: symbol(columns.y), x: symbol(columns.x) })),
  );

  const apparatus = lines(...pinsApparatus());

  // The university format's uncertainty working (docs/content/uncertainty-brief.md, decision 7).
  // The lab never reveals the lens's own focal length, so there is no accepted value to agree with.
  const { university } = start;
  const fit = start.fit(rightGraph);
  const quote = quoteWithUncertainty;
  const uncertaintyWorking =
    university && fit && fit.slope > 0
      ? lines(
          t("report.gen.uncertainty.rules"),
          t("report.gen.uncertainty.f", {
            f: quote(fit.slope, fit.slopeError),
            unit: slopeUnit,
            percent: ((100 * fit.slopeError) / fit.slope).toFixed(2),
          }),
        )
      : "";

  const conclusion = rightGraph && fText ? t(`${R}.conclusion`, { f: fText }) : "";
  return finishReport(attempt, events, start, {
    rightGraph,
    bench: benchScene,
    open,
    graphFindings,
    results: fText
      ? [
          {
            symbol: "f",
            text: fText,
            quoted:
              fit && fit.slope > 0 ? `${quote(fit.slope, fit.slopeError)} ${slopeUnit}` : undefined,
          },
        ]
      : [],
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
