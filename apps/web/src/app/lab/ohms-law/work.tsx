"use client";

// Tabulate, Plot, Analyse and Conclude for Ohm's law: the table, the graph and the analysis, with
// the coach's checks on each. Loaded the first time one of those steps shows, so the lab's first
// screen does not download the graph and analysis code (the lab's JavaScript budget).

import {
  fillDerived,
  fitLine,
  formatQuantity,
  formulaUnitFindings,
  GRAPH_RULES,
  parseTable,
  pointsFor,
  referenceLine,
  runRules,
  tableUncertainties,
  xIntercept,
  TABLE_RULES,
  toTableView,
  type Finding,
} from "@pa/analysis";
import { coachIsOn, coach, writeAnswer, type Advice } from "@pa/engine";
import {
  OHMS_LAW_ANALYSIS_RULES,
  OHMS_LAW_INSTRUMENTS,
  OHMS_LAW_PLOT,
  OHMS_LAW_ROWS,
  OHMS_LAW_STANDARD_TABLE,
  OHMS_LAW_TEMPLATES,
  ohmsLawExpected,
  ohmsLawReadingsIntoTable,
  plotsIAgainstV,
  slopeOf,
  typedQuantity,
  vInterceptOf,
  type OhmsLawReading,
} from "@pa/experiments";
import { t } from "@pa/i18n";
import { Button } from "@pa/ui/components/button";
import type { ReactNode } from "react";

import { aboutLabsDrawing } from "../lesson-progress";
import {
  graphColumnsFor,
  graphHelp,
  graphReady,
  graphView,
  paperIsWide,
  headingFor,
  useGraph,
} from "../graph-sheet";
import { GuideSlot } from "../guide-slot";
import { DESK, ON_STAGE } from "../parts";
import { AnswerLine, Calculator, GraphPanel, QuoteLine, TableBuilder } from "../lazy-panels";
import { flagsFor, hasEntries, type useTable, workOut } from "../table-builder";
import { showUncertainty } from "../uncertainty-format";
import type { useAttempt } from "../use-attempt";

const P = "experiments.ohms-law";

/** What the work steps need from the lab. */
export interface OhmsLawWorkProps {
  handle: NonNullable<ReturnType<typeof useAttempt>>;
  results: ReturnType<typeof useTable>;
  answers: Parameters<typeof writeAnswer>[0];
  uncertain: boolean;
  advice: Advice[];
  adviceCards: ReactNode[];
  readings: OhmsLawReading[];
  readingText: (r: OhmsLawReading) => string;
  levels: {
    tableAssist: boolean;
    tableMarks: boolean;
    graphAssist: boolean;
    graphMarks: boolean;
    analysisAssist: boolean;
    analysisMarks: boolean;
  };
  checked: string | undefined;
  setChecked: (s: string) => void;
  setAdvice: (a: Advice[]) => void;
  finishStep: (open?: readonly Finding[], labs?: readonly Finding[]) => Promise<void>;
}

function useOhmsLawWork(props: OhmsLawWorkProps) {
  const {
    handle,
    results,
    answers,
    uncertain,
    advice,
    readings,
    checked,
    setChecked,
    setAdvice,
    finishStep,
  } = props;
  const { tableAssist, tableMarks, graphMarks, analysisMarks } = props.levels;
  const state = handle.state;
  const plot = useGraph(handle);
  // The table (step 6).
  const table = results.table;
  const shownTable = tableAssist ? fillDerived(table) : table;
  const tableFindings = table.layout
    ? [
        ...runRules(TABLE_RULES, {
          table: parseTable(toTableView(shownTable)),
          plot: OHMS_LAW_PLOT,
          // The range the student chooses is PJ's, which the question sets; V follows from it.
          spread: "PJ",
        }),
        ...formulaUnitFindings(table),
      ]
    : [];
  const tableFlags = flagsFor(
    tableMarks
      ? tableFindings.filter((f) => f.severity !== "good")
      : advice.map((a) => a.finding).filter((f) => f.skill === "tabulation"),
  );
  const fillReadings = () => {
    const current = results.now();
    const newRowId = () => `row-${globalThis.crypto.randomUUID().slice(0, 8)}`;
    const cells = ohmsLawReadingsIntoTable(current, readings, newRowId);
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

  // The graph (step 7): I against V by default, or any two columns the student picks.
  const numericColumns = table.columns.filter((c) => c.role !== "notes");
  const graphColumns = graphColumnsFor(plot.graph, table.columns, OHMS_LAW_PLOT);
  const columnFor = (id: string) => table.columns.find((c) => c.id === id);
  const symbols = {
    x: columnFor(graphColumns.x)?.symbol ?? graphColumns.x,
    y: columnFor(graphColumns.y)?.symbol ?? graphColumns.y,
  };
  const graphData = pointsFor(shownTable, graphColumns.x, graphColumns.y);
  const graphShown = graphView(
    plot.graph,
    graphData,
    graphColumns,
    graphHelp(handle.state),
    true,
    paperIsWide(),
  );

  // The uncertainty layer (docs/content/uncertainty-brief.md): each cell's uncertainty, error bars
  // on I against V, and E and r from the least-squares line with theirs: E's where the line meets
  // the V axis, r's the same percentage as the slope's.
  const uncertainties = uncertain ? tableUncertainties(fillDerived(table)) : undefined;
  const bars = uncertainties
    ? new Map(
        [...uncertainties].map(([row, u]) => [
          row,
          { dx: u[graphColumns.x] ?? 0, dy: u[graphColumns.y] ?? 0 },
        ]),
      )
    : undefined;
  const lineUncertainty = (() => {
    if (!uncertain || graphData.length < 3 || new Set(graphData.map((p) => p.x)).size < 2)
      return undefined;
    const f = fitLine(graphData);
    if (!(f.slope < 0)) return undefined;
    const e = xIntercept(f);
    const r = -1 / f.slope;
    const rPercent = (100 * f.slopeError) / Math.abs(f.slope);
    return {
      slope: f.slopeError,
      E: { worked: e.error, percent: (100 * e.error) / Math.abs(e.value) },
      r: { worked: (r * rPercent) / 100, percent: rPercent },
    };
  })();
  // Where the line meets the V axis: the student's line, or the best fit before they draw one.
  const reachLine = graphShown.line ?? referenceLine(graphData)?.line;
  const intercept = reachLine && plotsIAgainstV(graphColumns) ? vInterceptOf(reachLine) : undefined;
  const graphFindings =
    graphData.length >= 2
      ? runRules(GRAPH_RULES, {
          sheet: graphShown.sheet,
          symbols,
          data: graphData,
          plotted: graphShown.plotted,
          line: graphShown.line,
          triangle: graphShown.triangle,
          // Both axes start from zero, and the line runs on to meet the V axis at E.
          reach: { x: [0, ...(intercept === undefined ? [] : [intercept])], y: [0] },
        })
      : [];
  const graphPart = (rule: string) =>
    rule === "graph-scale-small" || rule === "graph-off-sheet"
      ? "scale"
      : rule.startsWith("graph-line")
        ? "line"
        : rule.startsWith("graph-triangle")
          ? "triangle"
          : "points";
  const partFindings = { scale: [], points: [], line: [], triangle: [] } as Record<
    "scale" | "points" | "line" | "triangle",
    Finding[]
  >;
  for (const f of graphFindings) partFindings[graphPart(f.rule)].push(f);
  const graphFlagged = new Set(
    (graphMarks ? graphFindings : advice.map((a) => a.finding).filter((f) => f.skill === "graph"))
      .filter((f) => f.rule === "graph-misplotted" || f.rule === "graph-off-sheet")
      .flatMap((f) => f.rows ?? []),
  );

  // The analysis (step 8): the slope from the triangle, E where the line meets the V axis, and r.
  const graphUnits = {
    x: columnFor(graphColumns.x)?.unit ?? "",
    y: columnFor(graphColumns.y)?.unit ?? "",
  };
  const expected = ohmsLawExpected(
    graphShown.triangle,
    graphShown.line,
    graphColumns,
    graphUnits,
    answers,
  );
  const analysisFindings = runRules(OHMS_LAW_ANALYSIS_RULES, { answers, expected });
  const slope = graphShown.triangle && slopeOf(graphShown.triangle, graphUnits);
  const slopeUsed = slope && (typedQuantity(answers.slope, slope.slope) ?? slope.slope);
  const analysisFlags = (id: string) =>
    analysisMarks ? analysisFindings.filter((f) => f.column === id) : [];
  const write = (id: string) => (a: { value: string; unit: string }) => {
    const e = writeAnswer(answers, id, a);
    if (e) void handle.record([e]);
  };

  /** Finish a step, first letting the coach act once on what the step's checks found. */
  const finishChecked = async (
    findings: readonly Finding[],
    signature: string,
    labs: readonly Finding[] = [],
  ) => {
    const real = findings.filter((f) => f.severity !== "good");
    if (real.length && checked !== signature) {
      setChecked(signature);
      const out = coach(handle.state, real, "step-exit");
      await handle.record(out.events);
      setAdvice(out.advice);
      if (out.advice.length) return false;
    }
    await finishStep(real, labs);
    return true;
  };
  const finishPanelStep = async () => {
    if (state.step === "tabulate") {
      // At Auto the worked-out cells were filled in for the student; finishing writes them in.
      if (tableAssist) await keepWorkedCells();
      await finishChecked(tableFindings, `table:${JSON.stringify(shownTable)}`);
    } else if (state.step === "plot") {
      await finishChecked(
        graphFindings,
        `graph:${JSON.stringify(plot.graph)}`,
        aboutLabsDrawing(graphFindings, graphShown.drawn),
      );
    } else {
      await finishChecked(analysisFindings, `analysis:${JSON.stringify(answers)}`);
    }
  };
  return {
    table,
    shownTable,
    tableFlags,
    fillReadings,
    numericColumns,
    graphColumns,
    symbols,
    graphData,
    graphShown,
    uncertainties,
    bars,
    lineUncertainty,
    partFindings,
    graphFlagged,
    graphUnits,
    expected,
    slope,
    slopeUsed,
    analysisFlags,
    write,
    finishPanelStep,
    plot,
  };
}

/** The table, the graph sheet or the analysis, for the step the student is at. */
export function OhmsLawWork(props: OhmsLawWorkProps) {
  const { handle, results, answers, advice, adviceCards, readings, readingText } = props;
  const { tableAssist, tableMarks, graphAssist, graphMarks, analysisAssist, analysisMarks } =
    props.levels;
  const state = handle.state;
  const {
    table,
    shownTable,
    tableFlags,
    fillReadings,
    numericColumns,
    graphColumns,
    symbols,
    graphData,
    graphShown,
    uncertainties,
    bars,
    lineUncertainty,
    partFindings,
    graphFlagged,
    graphUnits,
    expected,
    slope,
    slopeUsed,
    analysisFlags,
    write,
    plot,
  } = useOhmsLawWork(props);
  return (
    <section
      data-tour={state.step === "tabulate" ? "table" : state.step === "plot" ? "graph" : "analyse"}
      className={state.step === "analyse" ? DESK : ON_STAGE}
    >
      {state.step === "tabulate" && (
        <TableBuilder
          table={table}
          shown={shownTable}
          assist={tableAssist}
          marks={tableMarks}
          flags={tableFlags}
          spec={{
            standard: OHMS_LAW_STANDARD_TABLE,
            templates: OHMS_LAW_TEMPLATES,
            defaultTemplate: "two-repeats",
            instruments: OHMS_LAW_INSTRUMENTS,
            defaultKind: "current",
            rowsNeeded: Math.max(OHMS_LAW_ROWS, new Set(readings.map((r) => r.pj)).size),
            readingsSummary: readings.length ? readings.map(readingText).join(" · ") : undefined,
          }}
          onRun={results.run}
          onFillReadings={coachIsOn(state) ? fillReadings : undefined}
          onWorkOut={workOut(handle)}
          onCommit={() => undefined}
          uncertainties={uncertainties}
          below={
            advice.length > 0 ? (
              <div className="flex flex-col gap-3 px-3 pb-3">{adviceCards}</div>
            ) : null
          }
        />
      )}
      {state.step === "plot" && (
        <GraphPanel
          state={plot.graph}
          view={graphShown}
          data={graphData}
          headings={{
            x: headingFor(table.columns, graphColumns.x),
            y: headingFor(table.columns, graphColumns.y),
          }}
          numericColumns={numericColumns}
          flaggedRows={graphFlagged}
          partFindings={partFindings}
          assist={graphAssist}
          showChecks={graphMarks && !graphAssist}
          canAsk={coachIsOn(state)}
          onRun={plot.run}
          latest={plot.now}
          bars={bars}
          below={
            advice.length > 0 ? <div className="flex flex-col gap-3">{adviceCards}</div> : null
          }
        />
      )}
      {state.step === "analyse" && (
        <section aria-label={t("lab.analyse.label")} className="flex w-full min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 border border-border bg-surface p-4">
            <h2 className="text-sm text-muted-foreground">{t("lab.analyse.label")}</h2>
            {!graphShown.triangle || !slope ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-soft">{t("lab.analyse.needTriangle")}</p>
                <Button
                  variant="outline"
                  onClick={() => void handle.dispatch({ type: "go-to-step", step: "plot" })}
                >
                  {t("lab.analyse.backToPlot")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 font-mono text-[15px]">
                <AnswerLine
                  id="slope"
                  unit={`${graphUnits.y} ${graphUnits.x}⁻¹`}
                  lead={t(`${P}.analyse.slopeLead`, {
                    rise: slope.rise.toFixed(2),
                    run: slope.run.toFixed(2),
                    yu: graphUnits.y,
                    xu: graphUnits.x,
                  })}
                  written={answers.slope}
                  expected={expected.slope}
                  assist={analysisAssist}
                  marks={analysisMarks && !analysisAssist}
                  flagged={analysisFlags("slope")}
                  onWrite={write("slope")}
                />
                {plotsIAgainstV(graphColumns) ? (
                  <>
                    <AnswerLine
                      id="E"
                      unit={graphUnits.x}
                      lead={t(`${P}.analyse.eLead`)}
                      written={answers.E}
                      expected={expected.E}
                      assist={analysisAssist}
                      marks={analysisMarks && !analysisAssist}
                      flagged={analysisFlags("E")}
                      onWrite={write("E")}
                    />
                    <AnswerLine
                      id="r"
                      unit="Ω"
                      lead={t(`${P}.analyse.rLead`, {
                        slope: slopeUsed ? slopeUsed.value.toPrecision(3) : "slope",
                      })}
                      written={answers.r}
                      expected={expected.r}
                      assist={analysisAssist}
                      marks={analysisMarks && !analysisAssist}
                      flagged={analysisFlags("r")}
                      onWrite={write("r")}
                    />
                    {lineUncertainty && (
                      <div className="flex flex-col gap-2">
                        <span className="font-mono text-sm text-soft">
                          {t("lab.analyse.uncertainty.slope", {
                            u: showUncertainty(lineUncertainty.slope),
                          })}
                        </span>
                        <QuoteLine
                          symbol="E"
                          unit={graphUnits.x}
                          worked={lineUncertainty.E.worked}
                          percent={lineUncertainty.E.percent}
                        />
                        <QuoteLine
                          symbol="r"
                          unit="Ω"
                          worked={lineUncertainty.r.worked}
                          percent={lineUncertainty.r.percent}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <p className="font-sans text-sm text-soft">
                    {t(`${P}.analyse.otherGraph`, symbols)}
                  </p>
                )}
                {analysisAssist && (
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
          {advice.length > 0 && <div className="flex flex-col gap-3">{adviceCards}</div>}
        </section>
      )}
    </section>
  );
}

/** The button that finishes Tabulate, Plot or Analyse, after the coach has had its say. */
export function OhmsLawWorkFinish(props: OhmsLawWorkProps) {
  const { finishPanelStep, graphShown, graphData } = useOhmsLawWork(props);
  const step = props.handle.state.step;
  // Off until the table has a reading in it, as Finish measuring is until one is taken.
  const needed = step === "tabulate" && !hasEntries(props.results.table);
  // At Auto the lab leads the student through the graph: finished when it is all on the paper.
  const undrawn = step === "plot" && props.levels.graphAssist && !graphReady(graphShown, graphData);
  return (
    <>
      <GuideSlot />
      {needed && <span className="text-sm text-soft">{t("lab.table.needed")}</span>}
      <Button disabled={needed || undrawn} onClick={() => void finishPanelStep()}>
        {step === "tabulate"
          ? t("lab.steps.finishTabulating")
          : step === "plot"
            ? t("lab.steps.finishPlotting")
            : t("lab.steps.finishAnalysing")}
      </Button>
    </>
  );
}

/** The conclusion, with E and r as the student wrote them or, at Auto, as worked out. */
export function OhmsLawConclusion(props: OhmsLawWorkProps) {
  const { answers } = props;
  const { expected, graphUnits } = useOhmsLawWork(props);
  return (
    <>
      {t(`${P}.conclude.text`, {
        // What the student wrote, or the worked-out value at Auto.
        E: answers.E?.value
          ? `${answers.E.value} ${answers.E.unit}`
          : expected.E
            ? formatQuantity(expected.E, 3, graphUnits.x)
            : "E",
        r: answers.r?.value
          ? `${answers.r.value} ${answers.r.unit}`
          : expected.r
            ? formatQuantity(expected.r, 3, "Ω")
            : "r",
      })}
    </>
  );
}
