"use client";

import {
  fillDerived,
  type Finding,
  fitLine,
  formatQuantity,
  type GraphContext,
  heading,
  largestPercentUncertainty,
  pointsFor,
  readingDecimals,
  runRules,
  type TableDesign,
  tableUncertainties,
} from "@pa/analysis";
import {
  type Attempt,
  type CoachState,
  type LabEvent,
  replay,
  type ReportFormat,
  reportProjection,
  type ReportState,
  type Snapshot,
} from "@pa/engine";
import {
  benchPeriod,
  gFromSlope,
  PENDULUM_PARTS,
  plotsTSquaredAgainstL,
  simplePendulum,
  slopeOf,
  typedQuantity,
} from "@pa/experiments";
import { type MessageKey, t } from "@pa/i18n";
import { ANTICIPATED_EVENT, DEFAULT_ENVIRONMENT, METRE_RULE } from "@pa/instruments";
import { type GraphView, headingFor } from "../graph-sheet";
import { aboutLabsDrawing } from "../lesson-progress";
import { reviewRun, type RunReview } from "../run-review";
import { figureDate, type FigureScene, figureScene } from "../snapshot-figure";
import { quoteWithUncertainty } from "../uncertainty-format";
import { figureAtTheEnd, levelOf, mistakesOf, putRight, type ReportFacts, sayable } from "./shared";
import { coachHistory } from "../coach-history";
import { workOf, type WorkOf } from "../run-work";

/**
 * The lab report's content (master plan, "Lab report"), generated from the attempt's events: the
 * WASSCE format, or the 15-section university format. Every number comes from the run's own
 * readings and the physics packages (rule 1). A section the student rewrote shows their text; the
 * rest follow the attempt, so they stay right as the work changes.
 */

export type ReportFigure = "bench" | "table" | "graph";

/** The sections of each format, in order. Each section id is its key under report.section. */
export const REPORT_SECTIONS: Record<
  ReportFormat,
  readonly { id: string; figure?: ReportFigure }[]
> = {
  wassce: [
    { id: "aim" },
    { id: "apparatus" },
    { id: "diagram", figure: "bench" },
    { id: "observations" },
    { id: "table", figure: "table" },
    { id: "graph", figure: "graph" },
    { id: "calculation" },
    { id: "precautions" },
    { id: "sources" },
    { id: "part-b" },
  ],
  university: [
    { id: "date-title" },
    { id: "aim" },
    { id: "apparatus" },
    { id: "diagram", figure: "bench" },
    { id: "theory" },
    { id: "method" },
    { id: "observations", figure: "table" },
    { id: "graph", figure: "graph" },
    { id: "calculation" },
    { id: "discussion" },
    { id: "precautions" },
    { id: "sources" },
    { id: "conclusion" },
    { id: "references" },
  ],
};

/**
 * A run's sections. WASSCE's format has no conclusion of its own; a student who has written one in
 * Your notes gets it, before the questions. An exam script keeps to the format.
 */
export function sectionsOf(
  report: ReportState,
  state: Pick<CoachState, "completed" | "mode">,
): readonly { id: string; figure?: ReportFigure }[] {
  const sections = REPORT_SECTIONS[report.format];
  const concluded = state.completed.includes("conclude") || report.texts.conclusion !== undefined;
  if (state.mode === "exam" || !concluded || sections.some((s) => s.id === "conclusion"))
    return sections;
  return sections.flatMap((s) => (s.id === "part-b" ? [{ id: "conclusion" }, s] : [s]));
}

/** The precautions WASSCE examiners look for: three earn the marks. */
export const PRECAUTIONS_NEEDED = 3;

export type SectionStatus = { kind: "done" } | { kind: "todo" } | { kind: "count"; n: number };

export interface ReportSection {
  id: string;
  title: string;
  figure: ReportFigure | undefined;
  /** What the attempt gives for this section. */
  generated: string;
  /** What the report shows: the student's text, or the generated one. */
  text: string;
  edited: boolean;
  status: SectionStatus;
}

export interface ReportContent {
  format: ReportFormat;
  title: string;
  date: string;
  sections: ReportSection[];
  /** Table 1: the student's table as the lab showed it. */
  table: { headings: string[]; rows: string[][] };
  /** Fig. 1 (the set-up) and Fig. 2 (the graph), drawn from the attempt. */
  bench: FigureScene;
  graph: FigureScene;
  /** What the coach pointed out and the student put right, for the "Coach's notes" option. */
  notes: string[];
  /** What it was worked out from, for Your notes. */
  facts: ReportFacts;
}

/** The pendulum's report, with the run's review (the exam marks the script from it). */
export interface PendulumReport extends ReportContent {
  review: RunReview;
}

/** What a report screen needs to know of its experiment. */
export interface ReportExperiment {
  id: string;
  title: string;
  /** The experiment has a model check, so the report links to its data template. */
  check?: boolean;
}

const P = "experiments.simple-pendulum";

/** Lines of a section, leaving out the ones that do not apply. */
export const lines = (...xs: (string | false | undefined)[]) => xs.filter(Boolean).join("\n");

/** A snapshot of the run as it stands, so the figures draw the final state. */
function atTheEnd(
  kind: "bench" | "graph",
  events: readonly LabEvent[],
  period: number,
  caption: string,
): Snapshot {
  const last = events.at(-1);
  return {
    id: `report-${kind}`,
    kind,
    step: "report",
    caption,
    auto: true,
    // A quarter period in, the bob hangs on the mark: the set-up as it is drawn in a report.
    bench: { time: period / 4, stopwatch: 0 },
    takenAt: last?.at ?? 0,
    point: { seq: Number.MAX_SAFE_INTEGER, device: "~", id: "~" },
    deleted: false,
  };
}

export function statusOf(id: string, text: string): SectionStatus {
  if (id === "precautions") {
    const n = text.split("\n").filter((l) => l.trim() !== "").length;
    return n >= PRECAUTIONS_NEEDED ? { kind: "done" } : { kind: "count", n };
  }
  return text.trim() === "" ? { kind: "todo" } : { kind: "done" };
}

/** The whole report for one run. Pure. */
export function reportContent(
  attempt: Attempt,
  events: readonly LabEvent[],
  g = DEFAULT_ENVIRONMENT.g,
): PendulumReport {
  const review = reviewRun(attempt, events, g);
  const report = replay(reportProjection, attempt, events);
  const { assembly, readings, state, view, columns, units, answers, shownTable, table } = review;
  const length = readings[0]?.l ?? simplePendulum.length;
  const period = benchPeriod(g, length);
  const title = t("report.gen.title", { experiment: t(`${P}.title`) });
  const date = figureDate(attempt.createdAt).split(",")[0]!;

  const placed = PENDULUM_PARTS.filter((p) => assembly[p] !== undefined);
  const letters = Object.fromEntries(placed.map((p, i) => [p, "ABCDEFGHIJ"[i]!]));
  const partName = (p: string) => t(`${P}.parts.${p}.name` as MessageKey);
  const key = placed.map((p) => `${letters[p]}: ${partName(p).toLowerCase()}`).join(", ");

  const lengths = [...new Set(readings.map((r) => r.l))].sort((a, b) => a - b);
  const fromOne = readings.some((r) => r.countedFromOne);
  const repeated = lengths.some((l) => readings.filter((r) => r.l === l).length >= 2);
  const symbol = (id: string) => table.columns.find((c) => c.id === id)?.symbol ?? id;
  const benchCaption = t("report.gen.benchCaption", { key });
  const graphCaption = t("report.gen.graphCaption", { y: symbol(columns.y), x: symbol(columns.x) });
  const bench = figureScene(attempt, events, atTheEnd("bench", events, period, benchCaption), 1);
  const graph = figureScene(attempt, events, atTheEnd("graph", events, period, graphCaption), 2);

  // Calculation: the slope from the student's triangle, then g, as the lab works them out.
  const s = view.triangle && slopeOf(view.triangle, units);
  const slopeUsed = s && (typedQuantity(answers.slope, s.slope) ?? s.slope);
  const gShown = review.g?.text;
  const forG = plotsTSquaredAgainstL(columns);
  const calculation =
    view.triangle && s
      ? lines(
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
          })} ${review.slope?.text ?? formatQuantity(s.slope)}`,
          forG &&
            slopeUsed &&
            `${t("lab.analyse.gFormula", {
              fourPiSquared: (4 * Math.PI ** 2).toFixed(2),
              slope: formatQuantity(slopeUsed).split(" ")[0]!,
            })} ${gShown ?? formatQuantity(gFromSlope(slopeUsed))}`,
        )
      : "";

  const precautions = lines(
    t(`${P}.tips.angle`),
    t(`${P}.tips.mark`),
    assembly.thread === "cork" && t(`${P}.tips.cork`),
    readings.length > 0 && !fromOne && t("report.gen.precaution.zero"),
    repeated && t(`${P}.tips.repeat`),
  );

  const stillIn = new Set(review.mistakes.filter((m) => m.stillIn).map((m) => m.rule));
  const sources = lines(
    stillIn.has("pendulum-count-from-one") && t("report.gen.source.countFromOne"),
    stillIn.has("pendulum-stopped-early") &&
      t("report.gen.source.stoppedEarly", { target: simplePendulum.swings }),
    stillIn.has("pendulum-thread-on-clamp") && t("report.gen.source.threadOnClamp"),
    t("report.gen.source.reaction"),
    t("report.gen.source.centre"),
  );

  const observations =
    readings.length === 0
      ? ""
      : t(readings.length === 1 ? "report.gen.observations.one" : "report.gen.observations", {
          stopwatch: simplePendulum.stopwatch.resolution,
          rule: METRE_RULE.resolution,
          n: readings.length,
          swings: simplePendulum.swings,
          lengths: lengths.length,
          min: lengths[0]!.toFixed(3),
          max: lengths.at(-1)!.toFixed(3),
        });

  const method = lines(
    assembly.thread === "clamp-arm"
      ? t("report.gen.method.buildClamp")
      : assembly.thread === "cork"
        ? t("report.gen.method.build")
        : undefined,
    readings.length > 0 &&
      t("report.gen.method.time", {
        swings: simplePendulum.swings,
        first: t(fromOne ? "report.gen.one" : "report.gen.zero"),
      }),
    readings.length > 0 &&
      t("report.gen.method.lengths", {
        n: readings.length,
        lengths: lengths.length,
        min: lengths[0]!.toFixed(3),
        max: lengths.at(-1)!.toFixed(3),
      }),
    state.completed.includes("plot") &&
      t("report.gen.method.analyse", {
        swings: simplePendulum.swings,
        y: symbol(columns.y),
        x: symbol(columns.x),
      }),
  );

  const conclusion = gShown
    ? lines(
        t("report.gen.conclusion", { g: gShown }),
        state.acceptedValueShown &&
          review.g &&
          t("report.gen.conclusionAccepted", {
            percent: Math.abs((review.g.value / g - 1) * 100).toFixed(1),
            accepted: g.toFixed(2),
          }),
      )
    : "";

  // The university format's uncertainty working (docs/content/uncertainty-brief.md, decision 7):
  // the least-squares uncertainty in the slope and so in g, the agreement with the accepted value
  // once it has been shown, and which reading's uncertainty is largest.
  const university = report.format === "university";
  const worked = fillDerived(table);
  const uncertainties = tableUncertainties(worked, { timing: 2 * ANTICIPATED_EVENT.delaySd });
  const points = pointsFor(worked, columns.x, columns.y);
  const fit =
    forG && points.length >= 3 && new Set(points.map((p) => p.x)).size >= 2
      ? fitLine(points)
      : undefined;
  const gU =
    fit && fit.slope > 0
      ? {
          g: (4 * Math.PI ** 2) / fit.slope,
          u: ((4 * Math.PI ** 2) / fit.slope) * (fit.slopeError / fit.slope),
          percent: (100 * fit.slopeError) / fit.slope,
        }
      : undefined;
  const quote = quoteWithUncertainty;
  const largest = largestPercentUncertainty(worked, uncertainties);
  const uncertaintyWorking =
    university && fit && gU
      ? lines(
          t("report.gen.uncertainty.rules"),
          t("report.gen.uncertainty.slope", {
            slope: quote(fit.slope, fit.slopeError),
            unit: units.y && units.x ? `${units.y} ${units.x}⁻¹` : "",
            percent: gU.percent.toFixed(2),
          }),
          t("report.gen.uncertainty.g", { g: quote(gU.g, gU.u) }),
        )
      : "";
  const discussion = university
    ? lines(
        gU &&
          state.acceptedValueShown &&
          t(
            Math.abs(gU.g - g) <= gU.u
              ? "report.gen.uncertainty.agrees"
              : "report.gen.uncertainty.differs",
            {
              g: quote(gU.g, gU.u),
              accepted: g.toFixed(2),
              away: (Math.abs(gU.g - g) / gU.u).toFixed(1),
            },
          ),
        largest &&
          t("report.gen.uncertainty.largest", {
            symbol: largest.symbol,
            percent: largest.percent.toFixed(2),
          }),
      )
    : "";

  // What the readings themselves allow g to be out by: the least certain row's l and T² together.
  const allowed = Math.max(
    0,
    ...worked.rows.map((r) => {
      const percent = (id: string) =>
        (100 * (uncertainties.get(r.id)?.[id] ?? 0)) / Math.abs(Number(r.cells[id]) || Infinity);
      return percent(columns.x) + percent(columns.y);
    }),
  );
  const facts: ReportFacts = {
    conclusion,
    rightGraph: forG,
    results: gShown
      ? [{ symbol: "g", text: gShown, quoted: gU && `${quote(gU.g, gU.u)} m s⁻²` }]
      : [],
    ...(review.g
      ? {
          accepted: {
            text: `${g.toFixed(2)} m s⁻²`,
            off: Math.abs((review.g.value / g - 1) * 100),
            allowed: allowed || undefined,
          },
        }
      : {}),
    worked,
    uncertainties,
    columns,
    sheet: view.sheet,
    // What the lab drew for the student is not a mistake of theirs.
    mistakes: sayable(review.mistakes).filter(
      (m) => !aboutLabsDrawing([{ ...m, severity: "warning" }], view.drawn).length,
    ),
  };

  const generated: Record<string, string> = {
    "date-title": `${date}. ${title}`,
    aim: t("report.gen.aim"),
    apparatus: placed.map((p) => `${letters[p]}: ${partName(p)}`).join("\n"),
    diagram: placed.length ? t("report.gen.diagram", { caption: benchCaption }) : "",
    theory: t("report.gen.theory"),
    method,
    observations,
    table: shownTable.columns.length ? t("report.gen.table") : "",
    graph: view.plotted.length ? t("report.gen.graph", { caption: graphCaption }) : "",
    calculation: lines(calculation || undefined, uncertaintyWorking || undefined),
    discussion,
    // In an exam the precautions and sources of error are the candidate's own to write.
    precautions: attempt.mode === "exam" ? "" : precautions,
    sources: attempt.mode === "exam" ? "" : sources,
    conclusion,
    references: "",
    "part-b": "",
  };

  return {
    ...assembleReport({
      report,
      state,
      generated,
      title,
      date,
      table: shownTable,
      bench,
      graph,
      facts,
    }),
    review,
  };
}

/** The graph as a report prints it (Fig. 2), for the experiments whose graph is two columns. */
export function graphFigure(g: {
  snapshot: Snapshot;
  experiment: string;
  caption: string;
  table: TableDesign;
  columns: { x: string; y: string };
  view: GraphView;
  footer: string;
}): FigureScene {
  const symbol = (id: string) => g.table.columns.find((c) => c.id === id)?.symbol ?? id;
  return {
    snapshot: g.snapshot,
    fig: 2,
    title: t("figure.title.graph", { experiment: g.experiment }),
    alt: t("figure.alt.graph", {
      caption: g.caption,
      y: symbol(g.columns.y),
      x: symbol(g.columns.x),
    }),
    legend: [],
    values: [
      g.view.plotted.length === 1
        ? t("figure.values.plotted.one")
        : t("figure.values.plotted", { count: g.view.plotted.length }),
    ],
    footer: g.footer,
    drawing: {
      kind: "graph",
      view: g.view,
      headings: {
        x: headingFor(g.table.columns, g.columns.x),
        y: headingFor(g.table.columns, g.columns.y),
      },
    },
  };
}

/** A report put together: each section's generated text, or the student's own in its place. */
export function assembleReport(r: {
  report: ReportState;
  state: Pick<CoachState, "completed" | "mode">;
  generated: Record<string, string>;
  title: string;
  date: string;
  /** The student's table as the lab showed it. */
  table: TableDesign;
  bench: FigureScene;
  graph: FigureScene;
  facts: ReportFacts;
}): ReportContent {
  const { report, generated, table } = r;
  return {
    format: report.format,
    title: r.title,
    date: r.date,
    sections: sectionsOf(report, r.state).map(({ id, figure }) => {
      const own = report.texts[id];
      const text = own ?? generated[id] ?? "";
      return {
        id,
        title: t(`report.section.${id}` as MessageKey),
        figure,
        generated: generated[id] ?? "",
        text,
        edited: own !== undefined,
        status: statusOf(id, text),
      };
    }),
    table: {
      headings: table.columns.map((c) => heading(c)),
      rows: table.rows
        .map((row) => table.columns.map((c) => row.cells[c.id] ?? ""))
        .filter((cells) => cells.some((c) => c.trim() !== "")),
    },
    bench: r.bench,
    graph: r.graph,
    notes: putRight(r.facts.mistakes),
    facts: r.facts,
  };
}

// What the reports of the other five experiments write the same way: the title, the figures' frames,
// the mistakes in the work, the uncertainty layer and the sections that do not depend on the bench.
// It stays in this file: in one of its own the bundler copies it into far more chunks, and the
// offline pack grows by 40 KB (e2e performance.spec.ts).

/** Decided per experiment: its rules, and what its bench and readings add. */
interface Practical extends WorkOf {
  id: string;
  version: number;
}

/** The report's start: the run's work as the lab showed it (Auto fills in for the student). */
export function startReport(attempt: Attempt, events: readonly LabEvent[], practical: Practical) {
  const P = `experiments.${practical.id}`;
  const work = workOf(
    attempt,
    events,
    practical,
    (state) => levelOf(state, "tabulation") === "auto",
  );
  const { state, table, columns, symbol, view } = work;
  const experiment = t(`${P}.title` as MessageKey);
  const footer = (at: number) =>
    t("figure.footer", {
      experiment,
      version: practical.version,
      date: figureDate(at),
      seed: attempt.seed,
    });
  const university = replay(reportProjection, attempt, events).format === "university";
  const graphCaption = t("report.gen.graphCaption", { y: symbol(columns.y), x: symbol(columns.x) });
  const graphSnapshot = figureAtTheEnd("graph", events, graphCaption);
  const worked = fillDerived(table);

  return {
    ...work,
    P,
    R: `${P}.report`,
    experiment,
    university,
    graphCaption,
    graphScene: graphFigure({
      snapshot: graphSnapshot,
      experiment,
      caption: graphCaption,
      table,
      columns,
      view,
      footer: footer(graphSnapshot.takenAt),
    }),
    /** The bench as it was left, in the frame every report's Fig. 1 has. */
    benchScene(
      caption: string,
      figure: Pick<FigureScene, "legend" | "values" | "drawing">,
    ): FigureScene {
      const snapshot = figureAtTheEnd("bench", events, caption);
      return {
        snapshot,
        fig: 1,
        title: t("figure.title.bench", { experiment }),
        alt: t(`${P}.report.benchAlt` as MessageKey, { caption }),
        footer: footer(snapshot.takenAt),
        ...figure,
      };
    },
    /** How many readings of each setting the table has room for. */
    room: table.columns.filter((c) => c.role === "measured" || c.role === "repeat").length,
    history: coachHistory(attempt, events),
    /** What is still wrong on the graph and in the answers, once the student has finished them. */
    graphMistakes: (
      rules: Parameters<
        typeof runRules<{ columns: typeof columns; symbols: { x: string; y: string } }>
      >[0],
      reach?: GraphContext["reach"],
    ): Finding[] =>
      state.completed.includes("plot") && work.data.length >= 2
        ? [
            ...work.graphFindings(reach),
            ...runRules(rules, {
              columns,
              symbols: { x: symbol(columns.x), y: symbol(columns.y) },
            }),
          ]
        : [],
    judgesAnalysis: state.completed.includes("analyse") && levelOf(state, "analysis") !== "auto",
    /** The table with every column worked out, and each cell's uncertainty. */
    worked,
    uncertainties: tableUncertainties(worked),
    /** The least-squares line through the readings, where the graph is the one asked for. */
    fit(rightGraph: boolean) {
      const points = rightGraph ? pointsFor(worked, columns.x, columns.y) : [];
      return points.length >= 3 && new Set(points.map((p) => p.x)).size >= 2
        ? fitLine(points)
        : undefined;
    },
  };
}

/** The report's end: the experiment's own sections, with the ones every report has. */
export function finishReport(
  attempt: Attempt,
  events: readonly LabEvent[],
  start: ReturnType<typeof startReport>,
  own: {
    rightGraph: boolean;
    bench: FigureScene;
    /** Every mistake in the work now, and the ones about the graph among them. */
    open: readonly Finding[];
    graphFindings: readonly Finding[];
    /** Mistakes that stay in the readings, whatever is put right later. */
    procedure?: ReadonlySet<string>;
    results: ReportFacts["results"];
    accepted?: ReportFacts["accepted"];
    sections: Record<
      | "apparatus"
      | "method"
      | "observations"
      | "calculation"
      | "uncertaintyWorking"
      | "precautions"
      | "sources"
      | "conclusion",
      string
    > & { diagram?: string };
  },
): ReportContent {
  const { P, R, state, table, shownTable, columns, view, worked, uncertainties } = start;
  const { rightGraph, sections: s } = own;
  const say = (part: string) => t(`${R}.${part}` as MessageKey);
  const title = t(`${R}.title` as MessageKey, { experiment: t(`${P}.title` as MessageKey) });
  const date = figureDate(attempt.createdAt).split(",")[0]!;
  const largest = largestPercentUncertainty(worked, uncertainties);
  // In an exam the precautions and sources of error are the candidate's own to write.
  const inExam = attempt.mode === "exam";
  return assembleReport({
    report: replay(reportProjection, attempt, events),
    state,
    generated: {
      "date-title": `${date}. ${title}`,
      aim: say("aim"),
      apparatus: s.apparatus,
      diagram: s.diagram ?? t("report.gen.diagram", { caption: own.bench.snapshot.caption }),
      theory: say("theory"),
      method: s.method,
      observations: s.observations,
      table: shownTable.columns.length ? say("table") : "",
      graph: view.plotted.length
        ? t((rightGraph ? `${R}.graph` : "report.gen.graph") as MessageKey, {
            caption: start.graphCaption,
          })
        : "",
      calculation: lines(s.calculation, s.uncertaintyWorking),
      discussion:
        start.university && largest
          ? t("report.gen.uncertainty.largest", {
              symbol: largest.symbol,
              percent: largest.percent.toFixed(2),
            })
          : "",
      precautions: inExam ? "" : s.precautions,
      sources: inExam ? "" : s.sources,
      conclusion: s.conclusion,
      references: "",
      "part-b": "",
    },
    title,
    date,
    table: shownTable,
    bench: own.bench,
    graph: start.graphScene,
    facts: {
      conclusion: s.conclusion,
      rightGraph,
      results: own.results,
      ...(own.accepted ? { accepted: own.accepted } : {}),
      worked,
      uncertainties,
      columns,
      sheet: view.sheet,
      mistakes: mistakesOf(
        start.history,
        // What the lab drew for the student is not a mistake of theirs.
        own.open.filter((f) => !aboutLabsDrawing(own.graphFindings, view.drawn).includes(f)),
        own.procedure ?? new Set(),
        table.rows,
      ),
    },
  });
}
