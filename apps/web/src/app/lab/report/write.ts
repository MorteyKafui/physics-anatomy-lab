import {
  fillDerived,
  fitLine,
  largestPercentUncertainty,
  pointsFor,
  runRules,
  tableUncertainties,
  type Finding,
  type GraphContext,
} from "@pa/analysis";
import { replay, reportProjection, type Attempt, type LabEvent } from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";

import { coachHistory } from "../coach-history";
import { aboutLabsDrawing } from "../lesson-progress";
import { workOf, type WorkOf } from "../run-work";
import { figureDate, type FigureScene } from "../snapshot-figure";
import { assembleReport, graphFigure, type ReportContent } from "./content";
import { figureAtTheEnd, levelOf, mistakesOf, type ReportFacts } from "./shared";

/**
 * What the reports of five experiments write the same way: the title, the figures' frames, the
 * mistakes in the work, the uncertainty layer and the sections that do not depend on the bench.
 * The pendulum's report (./content.ts) reads more from its timings and writes its own.
 */

/** Lines of a section, leaving out the ones that do not apply. */
export const lines = (...xs: (string | false | undefined)[]) => xs.filter(Boolean).join("\n");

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
