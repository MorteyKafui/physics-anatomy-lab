"use client";

import { formatQuantity, readingDecimals, runRules, xIntercept, type Finding } from "@pa/analysis";
import { eventsOnBenchTime, replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  asOhmsLawReading,
  benchProjection,
  OHMS_LAW_ANALYSIS_RULES,
  OHMS_LAW_PLOT,
  ohmsLaw,
  ohmsLawExpected,
  plotsIAgainstV,
  slopeOf,
  typedQuantity,
  wiredRight,
  WIRING_RULES,
  type OhmsLawReading,
  ohmsLawReach,
} from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/ohms-law-pages";

import type { ReportContent } from "../report/content";
import { answerText } from "../report/shared";
import { finishReport, lines, startReport } from "../report/write";
import { quoteWithUncertainty } from "../uncertainty-format";

/**
 * The Ohm's law report (master plan, "Lab report"), in the WASSCE or university format, generated
 * from the attempt's events as the pendulum's is. Every number comes from the run's own readings,
 * the experiment's apparatus and the analysis packages (AGENTS.md rule 1).
 */

const E = ohmsLaw;
import { ohmsLawApparatus } from "./apparatus";

const P = "experiments.ohms-law";
const R = `${P}.report`;

/** A negative number printed with the minus sign, not a hyphen, as a report is typeset. */
const minusSigns = (text: string) => text.replace(/(^|[\s(])-(?=\d)/gm, "$1−");
const KEY_LEFT_CLOSED = "ohms-law-key-left-closed";
const JOCKEY_SLID = "ohms-law-jockey-slid";
/** Mistakes in how the readings were taken: they stay in the readings, so they are sources of error. */
const PROCEDURE = new Set([KEY_LEFT_CLOSED, JOCKEY_SLID]);

/** The whole Ohm's law report for one run. Pure. */
export function ohmsLawReport(attempt: Attempt, events: readonly LabEvent[]): ReportContent {
  const start = startReport(attempt, events, {
    id: E.id,
    version: E.version,
    plot: OHMS_LAW_PLOT,
    read: true,
    spread: "PJ",
  });
  const { state, columns, symbol, units, view, answers } = start;
  const bench = replay(benchProjection, attempt, eventsOnBenchTime(attempt, events));
  const world = bench.world;

  const readings = state.readings
    .map(asOhmsLawReading)
    .filter((r): r is OhmsLawReading => r !== undefined);
  const positions = [...new Set(readings.map((r) => r.pj).filter((pj) => pj > 0))].sort(
    (a, b) => a - b,
  );
  const repeated = positions.some((pj) => readings.filter((r) => r.pj === pj).length >= 2);
  const cm = (m: number) => (m * 100).toFixed(1);
  const amps = world.ammeter.resolution;
  const volts = world.voltmeter.resolution;

  const expected = ohmsLawExpected(view.triangle, view.line, columns, units, answers);
  const iAgainstV = plotsIAgainstV(columns);

  // The figures: the circuit as wired, the key open, and the graph as it was drawn.
  const right = wiredRight(bench.leads);
  const benchCaption = t(right ? `${R}.benchCaption` : `${R}.benchCaptionAsWired`);
  const benchScene = start.benchScene(benchCaption, {
    legend: (["E", "K", "R", "A", "V", "PQ", "J"] as const).map((letter) => ({
      letter,
      name: t(`${R}.legend.${letter}`),
    })),
    values: [t(`${R}.values.leads`, { count: bench.leads.length })],
    drawing: {
      kind: "circuit",
      leads: bench.leads,
      // Lifted, resting where the last reading was taken (or near Q, as in the lab).
      jockey: {
        at: (readings.filter((r) => r.pj > 0).at(-1)?.pj ?? 0.95) * world.wireLength,
        pressed: false,
      },
      wireLength: world.wireLength,
    },
  });

  // The result: what the student wrote, or what was worked out for them at Auto.
  const s = view.triangle && slopeOf(view.triangle, units);
  const slopeUsed = s && (typedQuantity(answers.slope, s.slope) ?? s.slope);
  const slopeUnit = `${units.y} ${units.x}⁻¹`;
  const slopeText = answerText(answers.slope, expected.slope, slopeUnit);
  const eText = answerText(answers.E, expected.E, units.x);
  const rText = answerText(answers.r, expected.r, "Ω");

  const calculation =
    view.triangle && s
      ? minusSigns(
          lines(
            t("lab.analyse.slopeFormula", {
              yb: view.triangle.b.y.toFixed(readingDecimals(view.sheet.y)),
              ya: view.triangle.a.y.toFixed(readingDecimals(view.sheet.y)),
              yu: units.y,
              xb: view.triangle.b.x.toFixed(readingDecimals(view.sheet.x)),
              xa: view.triangle.a.x.toFixed(readingDecimals(view.sheet.x)),
              xu: units.x,
            }),
            `${t("lab.analyse.slopeStep", {
              rise: s.rise.toFixed(readingDecimals(view.sheet.y)),
              run: s.run.toFixed(readingDecimals(view.sheet.x)),
            })} ${slopeText ?? ""}`.trim(),
            iAgainstV && eText && t(`${R}.calcE`, { E: eText }),
            iAgainstV &&
              slopeUsed &&
              rText &&
              t(`${R}.calcR`, { slope: formatQuantity(slopeUsed, 3, slopeUnit), r: rText }),
          ),
        )
      : "";

  // Mistakes: what is still wrong in the work now, beside the coach's history.
  const raised = new Set(start.history.map((h) => h.rule));
  const graphFindings = start.graphMistakes([], ohmsLawReach(view.line, columns));
  const analysisFindings = start.judgesAnalysis
    ? runRules(OHMS_LAW_ANALYSIS_RULES, { answers, expected })
    : [];
  const open: Finding[] = [
    ...runRules(WIRING_RULES, { leads: bench.leads }),
    ...start.tableFindings(),
    ...graphFindings,
    ...analysisFindings,
  ];

  const precautions = lines(
    !raised.has(KEY_LEFT_CLOSED) && readings.length > 0 && t(`${R}.precaution.key`),
    !raised.has(JOCKEY_SLID) && positions.length > 0 && t(`${R}.precaution.jockey`),
    t(`${R}.precaution.parallax`),
    t(`${R}.precaution.connections`),
    repeated && t(`${R}.precaution.repeat`),
  );

  const sources = lines(
    raised.has(KEY_LEFT_CLOSED) && t(`${R}.source.keyLeftClosed`),
    raised.has(JOCKEY_SLID) && t(`${R}.source.jockeySlid`),
    t(`${R}.source.leastCount`, { amps, volts }),
    t(`${R}.source.voltmeter`),
    t(`${R}.source.contact`),
  );

  const observations =
    readings.length === 0
      ? ""
      : lines(
          t(`${R}.observations.meters`, { amps, volts, n: readings.length }),
          positions.length > 0 &&
            t(positions.length === 1 ? `${R}.observations.one` : `${R}.observations.positions`, {
              positions: positions.length,
              min: cm(positions[0]!),
              max: cm(positions.at(-1)!),
            }),
          readings.some((r) => r.pj === 0) && t(`${R}.observations.noContact`),
        );

  const method = lines(
    state.completed.includes("build") && t(right ? `${R}.method.wire` : `${R}.method.wireAsIs`),
    positions.length > 0 &&
      t(`${R}.method.readings`, { min: cm(positions[0]!), max: cm(positions.at(-1)!) }),
    repeated && t(`${R}.method.repeat`),
    state.completed.includes("plot") &&
      (iAgainstV
        ? t(`${R}.method.analyse`)
        : t(`${R}.method.analyseOther`, { y: symbol(columns.y), x: symbol(columns.x) })),
  );

  const apparatus = lines(...ohmsLawApparatus(world));

  // The university format's uncertainty working (docs/content/uncertainty-brief.md, decision 7):
  // the slope's least-squares uncertainty, E's where the line meets the V axis, r's the slope's
  // percentage, and the largest percentage uncertainty in the table. A real cell's E and r are not
  // known, so there is no accepted value to agree with.
  const { university } = start;
  const fit = start.fit(iAgainstV);
  const quote = quoteWithUncertainty;
  const byLine =
    fit && fit.slope < 0
      ? (() => {
          const e = xIntercept(fit);
          const r = -1 / fit.slope;
          const percent = (100 * fit.slopeError) / Math.abs(fit.slope);
          return { fit, percent, E: quote(e.value, e.error), r: quote(r, (r * percent) / 100) };
        })()
      : undefined;
  const eQuoted = byLine && `${byLine.E} ${units.x}`;
  const rQuoted = byLine && `${byLine.r} Ω`;
  const uncertaintyWorking =
    university && byLine
      ? [
          t("report.gen.uncertainty.rules"),
          t("report.gen.uncertainty.slope", {
            slope: quote(byLine.fit.slope, byLine.fit.slopeError),
            unit: slopeUnit,
            percent: byLine.percent.toFixed(2),
          }),
          t("report.gen.uncertainty.e", { E: byLine.E, unit: units.x }),
          t("report.gen.uncertainty.r", { r: byLine.r }),
        ].join("\n")
      : "";

  const conclusion =
    iAgainstV && eText && rText ? t(`${R}.conclusion`, { E: eText, r: rText }) : "";
  return finishReport(attempt, events, start, {
    rightGraph: iAgainstV,
    bench: benchScene,
    open,
    graphFindings,
    procedure: PROCEDURE,
    results: [
      ...(eText ? [{ symbol: "E", text: eText, quoted: eQuoted }] : []),
      ...(rText ? [{ symbol: "r", text: rText, quoted: rQuoted }] : []),
    ],
    sections: {
      apparatus,
      ...(bench.leads.length ? {} : { diagram: "" }),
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
