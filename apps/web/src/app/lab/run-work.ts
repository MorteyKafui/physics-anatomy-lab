import {
  fillDerived,
  formulaUnitFindings,
  GRAPH_RULES,
  parseTable,
  pointsFor,
  runRules,
  TABLE_RULES,
  toTableView,
  type Finding,
  type GraphContext,
} from "@pa/analysis";
import {
  answersProjection,
  coachProjection,
  graphProjection,
  replay,
  tableProjection,
  type Attempt,
  type CoachState,
  type LabEvent,
  type TableState,
} from "@pa/engine";

import { graphColumnsFor, graphHelp, graphView } from "./graph-sheet";

/**
 * What a student wrote in one run (their table, graph and answers) and the mistakes in it, for the
 * report, the exam's marking and Review of every experiment but the pendulum, whose own modules
 * read more from its timings. Each experiment adds its bench, its readings and its words.
 */
export interface WorkOf {
  /** The columns the question asks to be plotted. */
  plot: { x: string; y: string };
  /** Where the graph is read (graphView's last argument). */
  read?: Parameters<typeof graphView>[4];
  /**
   * The column whose readings should be spread out. Without one the table is a single run, whose
   * rows are not separate settings (the hot solid's minutes).
   */
  spread?: string;
}

/** The work as `shown` gives its table: worked out for the student, or as they wrote it. */
export function workOf(
  attempt: Attempt,
  events: readonly LabEvent[],
  { plot, read, spread }: WorkOf,
  shown: (state: CoachState, table: TableState) => boolean,
) {
  const state = replay(coachProjection, attempt, events);
  const table = replay(tableProjection, attempt, events);
  const shownTable = shown(state, table) ? fillDerived(table) : table;
  const graph = replay(graphProjection, attempt, events);
  const columns = graphColumnsFor(graph, table.columns, plot);
  const column = (id: string) => table.columns.find((c) => c.id === id);
  const symbol = (id: string) => column(id)?.symbol ?? id;
  const data = pointsFor(shownTable, columns.x, columns.y);
  const view = graphView(graph, data, columns, graphHelp(state), read);

  const tableFindings = (): Finding[] => {
    if (!shownTable.layout) return [];
    const parsed = parseTable(toTableView(shownTable));
    return spread === undefined
      ? runRules(TABLE_RULES, { table: parsed })
      : [...runRules(TABLE_RULES, { table: parsed, plot, spread }), ...formulaUnitFindings(table)];
  };
  /** `reach`: the values the graph must show besides its points. */
  const graphFindings = (reach?: GraphContext["reach"]): Finding[] =>
    data.length < 2
      ? []
      : runRules(GRAPH_RULES, {
          sheet: view.sheet,
          symbols: { x: symbol(columns.x), y: symbol(columns.y) },
          data,
          plotted: view.plotted,
          line: view.line,
          triangle: view.triangle,
          reach,
        });

  return {
    state,
    table,
    shownTable,
    columns,
    symbol,
    units: { x: column(columns.x)?.unit ?? "", y: column(columns.y)?.unit ?? "" },
    data,
    view,
    answers: replay(answersProjection, attempt, events),
    tableFindings,
    graphFindings,
  };
}

const SEVERE = new Set(["error", "warning"]);
/** The findings that are mistakes: a note or a "good" is not one. */
export const mistakes = (findings: readonly Finding[]) =>
  findings.filter((f) => SEVERE.has(f.severity));

/**
 * The work as the exam's rubric reads it. In an exam the coach is off and the help level is "on my
 * own", so the table, graph and answers are the candidate's own; Review also reads runs done at
 * Auto, where the lab drew the line for the student.
 */
export const handedInWork = (attempt: Attempt, events: readonly LabEvent[], work: WorkOf) =>
  workOf(attempt, events, work, (state) => state.mode !== "exam");

/** The facts every rubric asks for, whatever the experiment. */
export function sharedFacts(
  work: ReturnType<typeof workOf>,
  report: { sections: readonly { id: string; text: string }[] },
) {
  const { table, view } = work;
  // The precautions are the candidate's own words in the report (left empty in an exam).
  const precautions = report.sections.find((s) => s.id === "precautions")?.text ?? "";
  return {
    tabulated:
      table.columns.length > 0 &&
      table.rows.some((row) => Object.values(row.cells).some((v) => v.trim() !== "")),
    table: mistakes(work.tableFindings()),
    plotted: view.plotted.length > 0,
    line: view.line !== undefined,
    triangle: view.triangle !== undefined,
    precautions: precautions.split("\n").filter((l) => l.trim() !== "").length,
  };
}

/** Whether an answer has been written. */
export const written = (a: { value: string } | undefined) => (a?.value ?? "").trim() !== "";
