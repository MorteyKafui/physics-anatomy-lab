"use client";

// Tabulate, Plot and Analyse, the same in every experiment that gives a table and a graph: the
// working, the coach's marks on it, the desk on the stage and the button that finishes the step.
import {
  fillDerived,
  fitLine,
  parseTable,
  pointsFor,
  referenceLine,
  runRules,
  tableUncertainties,
  toTableView,
  type DrawnLine,
  type Finding,
  type GraphContext,
  type Quantity,
  type Rule,
} from "@pa/analysis";
import { coachIsOn, writeAnswer, type TableState } from "@pa/engine";
import { t } from "@pa/i18n";
import { Button } from "@pa/ui/components/button";
import type { ReactNode } from "react";

import {
  findingsByPart,
  graphColumnsFor,
  graphHelp,
  graphReady,
  graphView,
  headingFor,
  paperIsWide,
  type GraphView,
  type useGraph,
} from "./graph-sheet";
import { GuideTitle } from "./guide-parts";
import { GuideSlot } from "./guide-slot";
import { AnswerLine, Calculator, GraphPanel, QuoteLine, TableBuilder } from "./lazy-panels";
import { aboutLabsDrawing } from "./lesson-progress";
import { msg } from "./message";
import { DESK, ON_STAGE } from "./parts";
import { flagsFor, hasEntries, newRowId, workOut, type TableSpec } from "./table-builder";
import { showUncertainty } from "./uncertainty-format";
import type { AttemptHandle } from "./use-attempt";
import type { Lab, levelsOf } from "./use-lab";

type Axes = { x: string; y: string };
type Answers = Parameters<typeof writeAnswer>[0];

/** What an experiment's table, graph and analysis have of their own. */
export interface OwnWork<Id extends string> {
  /** The graph the question asks for, by column. */
  plot: Readonly<Axes>;
  /**
   * The column whose values the student chooses, for the range check. Undefined where the graph is
   * a curve: the range and straight-line outlier checks do not apply to its table; the checks of
   * headings and decimals do.
   */
  spread?: string;
  /** Lay the readings into the table. */
  fill: (
    table: TableState,
    newRowId: () => string,
  ) => { row: string; column: string; value: string }[];
  /** Where the graph is read (graphView). */
  readAt: Parameters<typeof graphView>[4];
  graphRules?: readonly Rule<{ columns: Axes; symbols: Axes }>[];
  /**
   * What the scales must reach besides the points: `line` is the student's, or the best fit before
   * they draw one.
   */
  reach?: (line: DrawnLine | undefined, columns: Axes) => GraphContext["reach"];
  /** Each answer as it should be, worked from what the student drew. */
  expected: (view: GraphView, columns: Axes, units: Axes) => Partial<Record<Id, Quantity>>;
  analysisRules: readonly Rule<{
    answers: Answers;
    expected: Partial<Record<Id, Quantity>>;
  }>[];
}

/** The student's table, graph and analysis as they stand, and what the coach finds in them. */
export function labWork<Id extends string>(
  lab: Lab,
  handle: AttemptHandle,
  plot: ReturnType<typeof useGraph>,
  /** Undefined until they load (use-marking-rules.ts). */
  rules: typeof import("./marking-rules") | undefined,
  levels: ReturnType<typeof levelsOf>,
  own: OwnWork<Id>,
) {
  const { results, answers, uncertain } = lab;
  const step = handle.state.step;
  const said = (skill: Finding["skill"]) =>
    lab.advice.map((a) => a.finding).filter((f) => f.skill === skill);

  // The table (step 6): the readings as the student wrote them, the rest worked out.
  const table = results.table;
  const shownTable = levels.tableAssist ? fillDerived(table) : table;
  const tableFindings = table.layout
    ? [
        ...runRules(rules?.TABLE_RULES ?? [], {
          table: parseTable(toTableView(shownTable)),
          ...(own.spread ? { plot: own.plot, spread: own.spread } : {}),
        }),
        ...(own.spread ? (rules?.formulaUnitFindings(table) ?? []) : []),
      ]
    : [];
  const tableFlags = flagsFor(
    levels.tableMarks ? tableFindings.filter((f) => f.severity !== "good") : said("tabulation"),
  );
  const fillReadings = () => {
    const current = results.now();
    const cells = own.fill(current, newRowId);
    const newRows = [...new Set(cells.map((c) => c.row))].filter(
      (id) => !current.rows.some((r) => r.id === id),
    );
    void results.run([
      ...newRows.map((id) => ({ type: "add-row" as const, id })),
      ...cells.map((c) => ({ type: "set-cell" as const, ...c })),
    ]);
  };
  const keepWorkedCells = () =>
    results.run(
      shownTable.rows.flatMap((row) => {
        const typed = table.rows.find((r) => r.id === row.id)?.cells ?? {};
        return table.columns
          .filter((c) => c.role === "mean" || c.role === "derived")
          .filter((c) => (row.cells[c.id] ?? "") !== (typed[c.id] ?? ""))
          .map((c) => ({
            type: "set-cell" as const,
            row: row.id,
            column: c.id,
            value: row.cells[c.id] ?? "",
          }));
      }),
    );

  // The graph (step 7): the one the question asks for, or any two columns the student picks.
  const columns = graphColumnsFor(plot.graph, table.columns, own.plot);
  const columnFor = (id: string) => table.columns.find((c) => c.id === id);
  const symbols = {
    x: columnFor(columns.x)?.symbol ?? columns.x,
    y: columnFor(columns.y)?.symbol ?? columns.y,
  };
  const units = { x: columnFor(columns.x)?.unit ?? "", y: columnFor(columns.y)?.unit ?? "" };
  const data = pointsFor(shownTable, columns.x, columns.y);
  const view = graphView(
    plot.graph,
    data,
    columns,
    graphHelp(handle.state),
    own.readAt,
    paperIsWide(),
  );
  const graphFindings =
    data.length >= 2
      ? runRules(rules?.GRAPH_RULES ?? [], {
          sheet: view.sheet,
          symbols,
          data,
          plotted: view.plotted,
          line: view.line,
          triangle: view.triangle,
          reach: own.reach?.(view.line ?? referenceLine(data)?.line, columns),
        })
      : [];
  const ownGraphFindings = runRules(own.graphRules ?? [], { columns, symbols });
  const partFindings = findingsByPart(graphFindings);
  const flaggedRows = new Set(
    (levels.graphMarks ? graphFindings : said("graph"))
      .filter((f) => f.rule === "graph-misplotted" || f.rule === "graph-off-sheet")
      .flatMap((f) => f.rows ?? []),
  );

  // The uncertainty layer (docs/content/uncertainty-brief.md): each cell's uncertainty, error bars
  // on the graph, and the least-squares line an answer's uncertainty is worked from.
  const uncertainties = uncertain ? tableUncertainties(fillDerived(table)) : undefined;
  const bars = uncertainties
    ? new Map(
        [...uncertainties].map(([row, u]) => [
          row,
          { dx: u[columns.x] ?? 0, dy: u[columns.y] ?? 0 },
        ]),
      )
    : undefined;
  const fit =
    uncertain && data.length >= 3 && new Set(data.map((p) => p.x)).size >= 2
      ? fitLine(data)
      : undefined;

  // The analysis (step 8).
  const expected = own.expected(view, columns, units);
  const analysisFindings = runRules(own.analysisRules, { answers, expected });
  /** The line an answer is written on, with the coach's marks beside it. */
  const answerLine = (id: Id, unit: string, lead: string) => (
    <AnswerLine
      id={id}
      unit={unit}
      lead={lead}
      written={answers[id]}
      expected={expected[id]}
      assist={levels.analysisAssist}
      marks={levels.analysisMarks && !levels.analysisAssist}
      flagged={levels.analysisMarks ? analysisFindings.filter((f) => f.column === id) : []}
      onWrite={(a) => {
        const e = writeAnswer(answers, id, a);
        if (e) void handle.record([e]);
      }}
    />
  );

  const finish = async () => {
    if (step === "tabulate") {
      // At Auto the worked-out cells were filled in for the student; finishing writes them in.
      if (levels.tableAssist) await keepWorkedCells();
      await lab.finishChecked(tableFindings, `table:${JSON.stringify(shownTable)}`);
    } else if (step === "plot") {
      await lab.finishChecked(
        [...ownGraphFindings, ...graphFindings],
        `graph:${JSON.stringify(plot.graph)}`,
        aboutLabsDrawing(graphFindings, view.drawn),
      );
    } else {
      await lab.finishChecked(analysisFindings, `analysis:${JSON.stringify(answers)}`);
    }
  };

  return {
    handle,
    levels,
    plot,
    table,
    shownTable,
    tableFlags,
    fillReadings,
    columns,
    symbols,
    units,
    data,
    view,
    ownGraphFindings,
    partFindings,
    flaggedRows,
    uncertainties,
    bars,
    fit,
    expected,
    answerLine,
    finish,
  };
}

type Work = Omit<ReturnType<typeof labWork>, "answerLine" | "expected">;

/** The table, the graph sheet or the analysis, for the step the student is at. */
export function WorkDesk({
  lab,
  work,
  spec,
  cards = lab.adviceCards,
  worstLinesOffered = true,
  notReady,
  children,
}: {
  lab: Lab;
  work: Work;
  /** What the table is started from; the readings' own count and summary with it. */
  spec: TableSpec;
  /** The coach's cards on this step's work. */
  cards?: ReactNode[];
  /** Not on a curve. */
  worstLinesOffered?: boolean;
  /** Why the analysis cannot start: something is missing from the graph. */
  notReady: string | undefined;
  /** The analysis's own lines. */
  children: ReactNode;
}) {
  const { handle, levels, table, columns, plot } = work;
  const { step } = handle.state;
  const coachOn = coachIsOn(handle.state);
  const spoken = lab.advice.length > 0;
  return (
    <section
      data-tour={step === "tabulate" ? "table" : step === "plot" ? "graph" : "analyse"}
      className={step === "analyse" ? DESK : ON_STAGE}
    >
      {step === "tabulate" && (
        <TableBuilder
          table={table}
          shown={work.shownTable}
          assist={levels.tableAssist}
          marks={levels.tableMarks}
          flags={work.tableFlags}
          spec={spec}
          onRun={lab.results.run}
          onFillReadings={coachOn ? work.fillReadings : undefined}
          onWorkOut={workOut(handle)}
          onCommit={() => undefined}
          uncertainties={work.uncertainties}
          below={spoken ? <div className="flex flex-col gap-3 px-3 pb-3">{cards}</div> : null}
        />
      )}
      {step === "plot" && (
        <GraphPanel
          state={plot.graph}
          view={work.view}
          data={work.data}
          headings={{
            x: headingFor(table.columns, columns.x),
            y: headingFor(table.columns, columns.y),
          }}
          numericColumns={table.columns.filter((c) => c.role !== "notes")}
          flaggedRows={work.flaggedRows}
          partFindings={work.partFindings}
          assist={levels.graphAssist}
          showChecks={levels.graphMarks && !levels.graphAssist}
          canAsk={coachOn}
          onRun={plot.run}
          latest={plot.now}
          bars={work.bars}
          worstLinesOffered={worstLinesOffered}
          below={
            spoken || (levels.graphMarks && work.ownGraphFindings.length > 0) ? (
              <div className="flex flex-col gap-3">
                {spoken ? cards : work.ownGraphFindings.map((f) => lab.card(f))}
              </div>
            ) : null
          }
        />
      )}
      {step === "analyse" && (
        <section aria-label={t("lab.analyse.label")} className="flex w-full min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 border border-border bg-surface p-4">
            <h2 className="text-sm text-muted-foreground">{t("lab.analyse.label")}</h2>
            {notReady !== undefined ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-soft">{notReady}</p>
                <Button
                  variant="outline"
                  onClick={() => void handle.dispatch({ type: "go-to-step", step: "plot" })}
                >
                  {t("lab.analyse.backToPlot")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 font-mono text-[15px]">
                {children}
                {levels.analysisAssist && (
                  <span className="font-sans text-xs text-muted-foreground">
                    {t("lab.analyse.workedOut")}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2 border border-border bg-surface p-4">
            <h2 className="text-sm text-muted-foreground">{t("lab.analyse.calculator")}</h2>
            <Calculator />
          </div>
          {spoken && <div className="flex flex-col gap-3">{cards}</div>}
        </section>
      )}
    </section>
  );
}

/** The guide's end at Tabulate, Plot and Analyse: the desk's own half of it, then the button. */
export function WorkFinish({ work }: { work: Work }) {
  const { step } = work.handle.state;
  // Off until the table has a reading in it, as Finish measuring is until one is taken: the table
  // loads a moment after the step, and finishing without it left no graph.
  const needed = step === "tabulate" && !hasEntries(work.table);
  // At Auto the lab leads the student through the graph: finished when it is all on the paper.
  const undrawn = step === "plot" && work.levels.graphAssist && !graphReady(work.view, work.data);
  return (
    <>
      <GuideSlot />
      {needed && <span className="text-sm text-soft">{t("lab.table.needed")}</span>}
      <Button disabled={needed || undrawn} onClick={() => void work.finish()}>
        {step === "tabulate"
          ? t("lab.steps.finishTabulating")
          : step === "plot"
            ? t("lab.steps.finishPlotting")
            : t("lab.steps.finishAnalysing")}
      </Button>
    </>
  );
}

/** The slope's uncertainty and each answer quoted with its own, for the uncertainty layer. */
export function LineUncertainty({
  slope,
  quotes,
}: {
  slope: number;
  quotes: readonly { symbol: string; unit: string; worked: number; percent: number }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-sm text-soft">
        {t("lab.analyse.uncertainty.slope", { u: showUncertainty(slope) })}
      </span>
      {quotes.map((q) => (
        <QuoteLine key={q.symbol} {...q} />
      ))}
    </div>
  );
}

/** The whole guide at Tabulate, Plot and Analyse: what the step is, why, and its end. */
export function WorkGuide({
  words,
  params,
  work,
}: {
  words: string;
  params?: Record<string, string | number>;
  work: Work;
}) {
  const { step } = work.handle.state;
  return (
    <>
      <GuideTitle>{msg(`${words}.${step}.title`)}</GuideTitle>
      <p className="text-soft">{msg(`${words}.${step}.why`, params)}</p>
      <WorkFinish work={work} />
    </>
  );
}
