"use client";

import { interceptSum, runRules, type Finding } from "@pa/analysis";
import { replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  asLensReading,
  convergingLens,
  LENS_ANALYSIS_RULES,
  LENS_GRAPH_RULES,
  LENS_PLOT,
  lensBenchProjection,
  lensExpected,
  plotsInverseVAgainstInverseU,
  screenImage,
  sharpScreenRange,
  type LensReading,
  LENS_PROCEDURE_RULES,
} from "@pa/experiments";
import { METRE_RULE } from "@pa/instruments";
import { t } from "@pa/i18n";
import "@pa/i18n/converging-lens-pages";

import { lineAcrossAxes } from "../graph-sheet";
import type { ReportContent } from "../report/content";
import { answerText, latestReadings } from "../report/shared";
import { quoteWithUncertainty } from "../uncertainty-format";
import { finishReport, lines, startReport } from "../report/write";

/**
 * The converging lens report (master plan, "Lab report"), in the WASSCE or university format,
 * generated from the attempt's events as the other labs' are. Every number comes from the run's
 * own readings, the experiment's apparatus and the analysis packages (AGENTS.md rule 1).
 */

const E = convergingLens;
import { lensApparatus } from "./apparatus";

const P = "experiments.converging-lens";
const R = `${P}.report`;

const FROM_EDGE = "lens-read-from-edge";
const NOT_COAXIAL = "lens-not-coaxial";
const BLURRED = "lens-blurred-image";
const AT_ANGLE = "lens-scale-at-angle";
const cm = (m: number) => (m * 100).toFixed(1);

/** The whole converging lens report for one run. Pure. */
export function convergingLensReport(attempt: Attempt, events: readonly LabEvent[]): ReportContent {
  const start = startReport(attempt, events, {
    id: E.id,
    version: E.version,
    plot: LENS_PLOT,
    read: "both-axes",
    spread: "u",
  });
  const { state, columns, symbol, units, view, answers } = start;
  const bench = replay(lensBenchProjection, attempt, events);
  const world = bench.world;

  const readings = state.readings
    .map(asLensReading)
    .filter((r): r is LensReading => r !== undefined);
  const us = [...new Set(readings.map((r) => r.u))].sort((a, b) => a - b);
  const repeated = us.some((u) => readings.filter((r) => r.u === u).length >= 2);
  // v at the smallest and largest u, as read: the image moves in as the object moves out.
  const vAt = (u: number) => readings.find((r) => r.u === u)!.v;

  const fUnit = units.x.replace("⁻¹", "") || "cm";
  const expected = lensExpected(view.line, columns, units, answers);
  const rightGraph = plotsInverseVAgainstInverseU(columns);

  // The figures: the bench as it was left, and the graph as it was drawn.
  const image = screenImage(world, bench);
  const sharp = image.kind === "image" && image.sharp;
  const benchCaption = t(sharp ? `${R}.benchCaption` : `${R}.benchCaptionAsLeft`);
  const benchScene = start.benchScene(benchCaption, {
    legend: (["R", "L", "S"] as const).map((letter) => ({
      letter,
      name: t(`${R}.legend.${letter}`),
    })),
    values: [
      t(`${R}.values.bench`, {
        u: cm(bench.lens - bench.object),
        s: cm(bench.screen - bench.lens),
      }),
    ],
    drawing: {
      kind: "optical",
      object: bench.object,
      lens: bench.lens,
      screen: bench.screen,
      offAxis: bench.offAxis,
      objectHalfHeight: E.objectHalfHeight,
      image:
        image.kind === "image"
          ? {
              at: image.sharpestAt,
              magnification: image.magnification,
              blur: image.blur,
              offset: image.offset,
            }
          : undefined,
    },
  });

  // The result: what the student wrote, or what was worked out for them at Auto.
  const m1Text = answerText(answers.m1, expected.m1, units.y);
  const m2Text = answerText(answers.m2, expected.m2, units.x);
  const fText = answerText(answers.f, expected.f, fUnit);
  const calculation =
    rightGraph && view.line
      ? lines(
          m1Text && t(`${R}.calcM1`, { m1: m1Text }),
          m2Text && t(`${R}.calcM2`, { m2: m2Text }),
          m1Text && m2Text && fText && t(`${R}.calcF`, { m1: m1Text, m2: m2Text, f: fText }),
        )
      : "";

  // Mistakes: what is still wrong in the work now, beside the coach's history.
  // The readings the table uses: one taken again counts in place of the one before it.
  const judged = latestReadings(readings, (r) => r.u, start.room);
  // How each reading was taken is kept with it, so a mistake put right before the reading is not in
  // the result, and one the coach never saw is.
  const taken = runRules(LENS_PROCEDURE_RULES, { readings: judged, noImageAt: [] });
  const raised = new Set(taken.map((x) => x.rule));
  const across = view.line && rightGraph ? lineAcrossAxes(view.line) : undefined;
  const graphFindings = start.graphMistakes(LENS_GRAPH_RULES, {
    x: [0, ...(across ? [across.to.x] : [])],
    y: [0, ...(across ? [across.from.y] : [])],
  });
  const analysisFindings = start.judgesAnalysis
    ? runRules(LENS_ANALYSIS_RULES, { answers, expected })
    : [];
  const open: Finding[] = [
    ...taken,
    ...start.tableFindings(),
    ...graphFindings,
    ...analysisFindings,
  ];

  const precautions = lines(
    !raised.has(NOT_COAXIAL) && t(`${R}.precaution.coaxial`),
    !raised.has(BLURRED) && readings.length > 0 && t(`${R}.precaution.sharp`),
    !raised.has(FROM_EDGE) && readings.length > 0 && t(`${R}.precaution.centre`),
    !raised.has(AT_ANGLE) && t(`${R}.precaution.parallax`),
    t(`${R}.precaution.clean`),
    repeated && t(`${R}.precaution.repeat`),
  );

  // How far the screen can move with the image still looking sharp, at the first u read.
  const range = us.length ? sharpScreenRange(world, us[0]! / 100) : undefined;
  const sources = lines(
    raised.has(NOT_COAXIAL) && t(`${R}.source.notCoaxial`),
    raised.has(BLURRED) && t(`${R}.source.blurred`),
    raised.has(FROM_EDGE) && t(`${R}.source.fromEdge`, { cm: cm(E.holderHalfWidth) }),
    raised.has(AT_ANGLE) && t(`${R}.source.atAngle`),
    t(`${R}.source.leastCount`, { cm: METRE_RULE.resolution }),
    range &&
      t(`${R}.source.sharpRange`, {
        range: ((range.to - range.from) * 100).toFixed(1),
        u: us[0]!.toFixed(1),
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
          us.length > 1 &&
            t(`${R}.observations.trend`, {
              umin: us[0]!.toFixed(1),
              umax: us.at(-1)!.toFixed(1),
              vmax: vAt(us[0]!).toFixed(1),
              vmin: vAt(us.at(-1)!).toFixed(1),
            }),
          t(`${R}.observations.image`),
          bench.noImageAt.length > 0 &&
            t(`${R}.observations.noImage`, { u: cm(Math.min(...bench.noImageAt)) }),
        );

  const method = lines(
    state.completed.includes("build") && t(`${R}.method.setUp`),
    us.length > 0 &&
      t(`${R}.method.readings`, { min: us[0]!.toFixed(1), max: us.at(-1)!.toFixed(1) }),
    repeated && t(`${R}.method.repeat`),
    state.completed.includes("plot") &&
      (rightGraph
        ? t(`${R}.method.analyse`)
        : t(`${R}.method.analyseOther`, { y: symbol(columns.y), x: symbol(columns.x) })),
  );

  const apparatus = lines(...lensApparatus());

  // The university format's uncertainty working (docs/content/uncertainty-brief.md, decision 7).
  // The lab never reveals the lens's own focal length, so there is no accepted value to agree with.
  const { university } = start;
  const fit = start.fit(rightGraph);
  const quote = quoteWithUncertainty;
  const byLine = (() => {
    if (!fit || !(fit.slope < 0)) return undefined;
    const sum = interceptSum(fit);
    if (!(sum.value > 0)) return undefined;
    const f = 2 / sum.value;
    const u = (2 * sum.error) / sum.value ** 2;
    return { sum, f: quote(f, u), percent: (100 * u) / f };
  })();
  const fQuoted = byLine && `${byLine.f} ${fUnit}`;
  const uncertaintyWorking =
    university && byLine
      ? lines(
          t("report.gen.uncertainty.rules"),
          t("report.gen.uncertainty.sum", {
            sum: quote(byLine.sum.value, byLine.sum.error),
            unit: units.x,
          }),
          t("report.gen.uncertainty.f", {
            f: byLine.f,
            unit: fUnit,
            percent: byLine.percent.toFixed(2),
          }),
        )
      : "";

  const conclusion = rightGraph && fText ? t(`${R}.conclusion`, { f: fText }) : "";
  return finishReport(attempt, events, start, {
    rightGraph,
    bench: benchScene,
    open,
    graphFindings,
    results: fText ? [{ symbol: "f", text: fText, quoted: fQuoted }] : [],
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
