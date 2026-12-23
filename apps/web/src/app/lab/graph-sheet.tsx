"use client";

import {
  decimalsForResolution,
  divisionsOf,
  heading,
  lineToXAxis,
  lineToYAxis,
  onPaper,
  plotMiss,
  readingDecimals,
  referenceLine,
  SHEET,
  sheetSize,
  suggestAxis,
  suggestTriangle,
  type Axis,
  type DesignColumn,
  type DrawnLine,
  type Finding,
  type PlottedPoint,
  type Point,
  type Sheet,
  type SlopeTriangle,
} from "@pa/analysis";
import {
  coachIsOn,
  decideGraph,
  EMPTY_GRAPH,
  graphProjection,
  helpLevelFor,
  replay,
  type CoachState,
  type GraphCommand,
  type GraphState,
} from "@pa/engine";
import { t } from "@pa/i18n";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { AttemptHandle } from "./use-attempt";

/** The graph as of every decided change, even one still being saved. */
export function useGraph(handle: AttemptHandle | undefined) {
  const saved = useMemo(
    () => (handle ? replay(graphProjection, handle.attempt, handle.events) : EMPTY_GRAPH),
    [handle],
  );
  // What the student just did, shown at once while it is saved, so a scale they pick never
  // flicks back to the old one for a moment.
  const [pendingView, setPendingView] = useState<GraphState>();
  const graph = pendingView ?? saved;
  const live = useRef<GraphState>(EMPTY_GRAPH);
  const saving = useRef(0);
  useEffect(() => {
    if (saving.current === 0) live.current = saved;
  }, [saved]);

  const run = useCallback(
    async (commands: readonly GraphCommand[]) => {
      if (!handle) return;
      const news = [];
      let state = live.current;
      for (const c of commands) {
        const d = decideGraph(state, c);
        if (!d.ok) continue;
        news.push(...d.events);
        state = d.events.reduce(
          (s, e) =>
            graphProjection.apply(s, { ...e, id: "", attemptId: "", seq: 0, device: "", at: 0 }),
          state,
        );
      }
      if (!news.length) return;
      live.current = state;
      setPendingView(state);
      saving.current += 1;
      try {
        await handle.record(news);
      } finally {
        saving.current -= 1;
        if (saving.current === 0) setPendingView(undefined);
      }
    },
    [handle],
  );
  const now = useCallback(() => live.current, []);
  return { graph, run, now };
}

/** What the sheet shows: the student's own work, or at Auto what is drawn for them. */
export interface GraphView {
  sheet: Sheet;
  plotted: PlottedPoint[];
  line: DrawnLine | undefined;
  triangle: SlopeTriangle | undefined;
  /** Which parts the lab drew rather than the student. */
  drawn: { sheet: boolean; plotted: boolean; line: boolean; triangle: boolean };
  /**
   * The line and the triangle the lab would draw, for "Draw it for me". No line: the graph is a curve.
   * No triangle: the graph is read at its axes, not by its slope.
   */
  worked: { line: DrawnLine | undefined; triangle: SlopeTriangle | undefined };
}

/**
 * How much of the graph the lab gives (ADR 0058). The student always plots it. At Auto the lab
 * chooses the scales; "draws" is for a run whose Plot step is finished, where a part the student
 * never drew (as in runs from before they plotted at Auto) is filled in, so its later steps still
 * have a graph to read.
 */
export type GraphHelp = "draws" | "scales" | "none";

export const graphHelp = (state: CoachState): GraphHelp =>
  !coachIsOn(state) || helpLevelFor(state, "graph") !== "auto"
    ? "none"
    : state.completed.includes("plot")
      ? "draws"
      : "scales";

/** Whether the paper lies on its side: on a screen wider than it is tall, its squares are larger. */
export const paperIsWide = () =>
  typeof window !== "undefined" && window.matchMedia("(min-width: 48rem)").matches;

/**
 * This reading's cross is on the paper, where the reading says now: one taken again, or a table put
 * right, moves its point, and the old cross no longer stands for it.
 */
export const plottedRight = (view: Pick<GraphView, "plotted" | "sheet">, d: PlottedPoint) =>
  view.plotted.some((p) => p.row === d.row && !plotMiss(view.sheet, p, d));

/** Everything the graph needs is on the paper: each point and, unless it is a curve, the line. */
export const graphReady = (view: GraphView, data: readonly PlottedPoint[]) =>
  data.length > 0 &&
  data.every((d) => plottedRight(view, d)) &&
  (view.line !== undefined || view.worked.line === undefined);

/** The part of the graph each rule marks. */
const graphPart = (rule: string) =>
  rule === "graph-scale-small" || rule === "graph-off-sheet"
    ? "scale"
    : rule.startsWith("graph-line")
      ? "line"
      : rule.startsWith("graph-triangle")
        ? "triangle"
        : "points";

/** The findings on a graph, by the part each is about. */
export function findingsByPart(findings: readonly Finding[]) {
  const parts: Record<ReturnType<typeof graphPart>, Finding[]> = {
    scale: [],
    points: [],
    line: [],
    triangle: [],
  };
  for (const f of findings) parts[graphPart(f.rule)].push(f);
  return parts;
}

/**
 * The columns the graph plots: the ones the student set the axes to, else the experiment's own
 * plot (T² against l) when the table has both, else the first and last numeric columns.
 */
export function graphColumnsFor(
  state: GraphState,
  columns: readonly DesignColumn[],
  preferred: { x: string; y: string },
): { x: string; y: string } {
  if (state.sheet) return { x: state.sheet.x.column, y: state.sheet.y.column };
  const numeric = columns.filter((c) => c.role !== "notes");
  const has = (id: string) => numeric.some((c) => c.id === id);
  if (has(preferred.x) && has(preferred.y)) return preferred;
  return { x: numeric[0]?.id ?? preferred.x, y: numeric.at(-1)?.id ?? preferred.y };
}

/** An axis heading for a column, "T²/s²", or the column's id if it has gone. */
export const headingFor = (columns: readonly DesignColumn[], id: string) => {
  const c = columns.find((x) => x.id === id);
  return c ? heading(c) : id;
};

/** The scales the app starts from: at Auto the careful choice, otherwise axes from zero. */
export function startingSheet(
  data: readonly Point[],
  columns: { x: string; y: string },
  careful: boolean,
  landscape = false,
): Sheet {
  const n = divisionsOf({ landscape });
  const turned = landscape ? { landscape } : {};
  const xs = data.map((p) => p.x);
  const ys = data.map((p) => p.y);
  const pad = (v: number[]) => (v.length ? v : [0, 1]);
  return careful
    ? {
        ...turned,
        x: suggestAxis(columns.x, pad(xs), n.x),
        y: suggestAxis(columns.y, pad(ys), n.y),
      }
    : {
        ...turned,
        x: suggestAxis(columns.x, [0, ...pad(xs)], n.x),
        y: suggestAxis(columns.y, [0, ...pad(ys)], n.y),
      };
}

/** A line carried on to meet both axes, from where it crosses x = 0 to where it crosses y = 0. */
export function lineAcrossAxes(line: DrawnLine): DrawnLine | undefined {
  const { from, to } = line;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 || dy === 0) return undefined;
  const y0 = from.y - (from.x * dy) / dx;
  const x0 = from.x - (from.y * dx) / dy;
  return { from: { x: 0, y: y0 }, to: { x: x0, y: 0 } };
}

export function graphView(
  state: GraphState,
  data: readonly PlottedPoint[],
  columns: { x: string; y: string },
  help: GraphHelp,
  /**
   * The graph is read where its line meets an axis (Ohm's law: E where I = 0), so even the worked
   * sheet at Auto starts both axes from zero, as the question asks. "both-axes": it is read where
   * the line meets each axis (the lens's two intercepts), so the worked line runs from one axis
   * to the other and the worked sheet reaches both. "y-axis": it is read where the line meets the
   * y axis, x = 0 (the method of mixtures: V where 1/T = 0, below zero), so the worked line is
   * carried back to that axis, the worked sheet reaches it, and its slope is asked for too.
   * "points": the graph is a curve read for its highest point (the method of mixtures with a hot
   * solid, θ against t), so the worked sheet fits the points and no line or triangle is drawn.
   */
  fromOrigin: boolean | "both-axes" | "y-axis" | "points" = false,
  /** A sheet not yet marked starts on its side. */
  landscape = false,
): GraphView {
  const given = help !== "none";
  const fitted = referenceLine(data)?.line;
  const across = fromOrigin === "both-axes" && fitted ? lineAcrossAxes(fitted) : undefined;
  const back = fromOrigin === "y-axis" && fitted ? lineToYAxis(fitted) : undefined;
  const sheet =
    state.sheet ??
    startingSheet(
      across && given
        ? [...data, across.from, across.to]
        : back && given
          ? [...data, back.from, back.to]
          : data,
      columns,
      given && (!fromOrigin || fromOrigin === "points"),
      landscape && help !== "draws",
    );
  // Read where it meets the V axis: the worked line is carried on to the axis, as on paper.
  const best =
    fromOrigin === "points"
      ? undefined
      : (across ?? back ?? (fitted && fromOrigin ? lineToXAxis(fitted) : fitted));
  // Read at both axes, the graph's slope is not asked for, so no triangle is drawn for it.
  const triangleOn = (line: DrawnLine | undefined) =>
    line && data.length >= 2 && fromOrigin !== "both-axes" && fromOrigin !== "points"
      ? suggestTriangle(sheet, line, data)
      : undefined;
  const worked = { line: best, triangle: triangleOn(state.line ?? best) };
  const asked = {
    sheet: given && !state.sheet,
    plotted: state.byLab.plotted.length > 0,
    line: state.byLab.line,
    triangle: state.byLab.triangle,
  };
  if (help !== "draws")
    return {
      sheet,
      plotted: state.plotted,
      line: state.line,
      triangle: state.triangle,
      drawn: asked,
      worked,
    };
  const plotted = state.plotted.length ? state.plotted : [...data];
  const line = state.line ?? best;
  const triangle = state.triangle ?? triangleOn(line);
  return {
    sheet,
    plotted,
    line,
    triangle,
    drawn: {
      sheet: !state.sheet,
      plotted: asked.plotted || (!state.plotted.length && data.length > 0),
      line: asked.line || (!state.line && line !== undefined),
      triangle: asked.triangle || (!state.triangle && triangle !== undefined),
    },
    worked,
  };
}

/** The drawing's margins round the paper, mm: room for the scales and the headings. */
const MARGIN = { left: 26, top: 10, right: 8, bottom: 26 };
/** The whole drawing in its own units, mm: the paper as it lies, with its margins. */
export function graphBox(sheet: Pick<Sheet, "landscape">, margin = MARGIN) {
  const { widthMm, heightMm } = sheetSize(sheet);
  return {
    x: -margin.left,
    y: -margin.top,
    w: widthMm + margin.left + margin.right,
    h: heightMm + margin.top + margin.bottom,
  };
}
/** A height up the paper, as the drawing measures it: down from the top. */
export const svgY = (sheet: Pick<Sheet, "landscape">, mm: number) => sheetSize(sheet).heightMm - mm;
export const fmt = (axis: Axis, v: number) => v.toFixed(decimalsForResolution(axis.per2cm));
/** A value read off the sheet, to a small square: as the working in Analyse shows it. */
export const read = (axis: Axis, v: number) => v.toFixed(readingDecimals(axis));

function gridPath(size: { widthMm: number; heightMm: number }, step: number, skip?: number) {
  let d = "";
  for (let x = 0; x <= size.widthMm + 1e-9; x += step)
    if (!skip || Math.round(x) % skip !== 0) d += `M${x} 0V${size.heightMm}`;
  for (let y = 0; y <= size.heightMm + 1e-9; y += step)
    if (!skip || Math.round(y) % skip !== 0) d += `M0 ${y}H${size.widthMm}`;
  return d;
}
const ruling = (landscape: boolean) => {
  const size = sheetSize({ landscape });
  return {
    minor: gridPath(size, SHEET.squareMm, 10),
    medium: gridPath(size, 10, SHEET.divisionMm),
    major: gridPath(size, SHEET.divisionMm),
  };
};
const RULINGS = { upright: ruling(false), landscape: ruling(true) };

/** The paper and its ruling: drawn again only when it is turned or changes colour. */
const Ruling = memo(function Ruling({ landscape, mono }: { landscape: boolean; mono: boolean }) {
  const { widthMm, heightMm } = sheetSize({ landscape });
  const { minor, medium, major } = RULINGS[landscape ? "landscape" : "upright"];
  const tone = (part: string) => `var(--pa-graph-${mono ? "mono-" : ""}${part})`;
  return (
    <>
      <rect x={0} y={0} width={widthMm} height={heightMm} fill={tone("paper")} />
      <path d={minor} stroke={tone("grid-minor")} strokeWidth={0.15} fill="none" />
      <path d={medium} stroke={tone("grid-major")} strokeWidth={0.3} fill="none" />
      <path d={major} stroke={tone("grid-major")} strokeWidth={0.55} fill="none" />
      <rect
        x={0}
        y={0}
        width={widthMm}
        height={heightMm}
        fill="none"
        stroke={tone("frame")}
        strokeWidth={0.6}
      />
    </>
  );
});

/**
 * The sheet itself: ruling, scales, labels, the points, the line and the slope triangle. The Plot
 * step draws it with its tools on top; snapshots and exports draw it on its own.
 */
export function GraphDrawing({
  view,
  headings,
  mono,
  flaggedRows = new Set(),
  mark = true,
  bars,
  worst,
}: {
  view: GraphView;
  headings: { x: string; y: string };
  mono: boolean;
  flaggedRows?: ReadonlySet<string>;
  /** The sheet's own mark; a labelled figure carries the mark in its footer instead. */
  mark?: boolean;
  /**
   * The uncertainty layer (docs/content/uncertainty-brief.md, decision 5): each plotted row's
   * error bars, ± dx and ± dy in the axes' own units, drawn at true size.
   */
  bars?: ReadonlyMap<string, { dx: number; dy: number }>;
  /** The steepest and least steep lines through the error bars, as y = slope x + intercept. */
  worst?: {
    steepest: { slope: number; intercept: number };
    leastSteep: { slope: number; intercept: number };
  };
}) {
  const { sheet } = view;
  const tone = (part: string) => `var(--pa-graph-${mono ? "mono-" : ""}${part})`;
  const triangleC = view.triangle && { x: view.triangle.b.x, y: view.triangle.a.y };
  const { widthMm, heightMm } = sheetSize(sheet);
  const divisions = divisionsOf(sheet);
  const paperOf = (p: Point) => {
    const q = onPaper(sheet, p);
    return { x: q.x, y: svgY(sheet, q.y) };
  };
  return (
    <>
      <Ruling landscape={sheet.landscape === true} mono={mono} />

      <g fontFamily="var(--font-mono)" fontSize={4.2} fill={tone("label")}>
        {Array.from({ length: divisions.x + 1 }, (_, k) => (
          <text key={`x${k}`} x={k * SHEET.divisionMm} y={heightMm + 6} textAnchor="middle">
            {fmt(sheet.x, sheet.x.start + k * sheet.x.per2cm)}
          </text>
        ))}
        {Array.from({ length: divisions.y + 1 }, (_, k) => (
          <text key={`y${k}`} x={-2} y={svgY(sheet, k * SHEET.divisionMm) + 1.5} textAnchor="end">
            {fmt(sheet.y, sheet.y.start + k * sheet.y.per2cm)}
          </text>
        ))}
        <text x={widthMm / 2} y={heightMm + 13} textAnchor="middle" fontSize={5}>
          {headings.x}
        </text>
        <text x={-24} y={-4} fontSize={5}>
          {headings.y}
        </text>
        {mark && (
          <text x={widthMm} y={heightMm + 13} textAnchor="end" fontSize={3.6} fill={tone("mark")}>
            {t("lab.graph.mark")}
          </text>
        )}
      </g>

      {view.line && (
        <line
          {...(() => {
            const a = paperOf(view.line.from);
            const b = paperOf(view.line.to);
            return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
          })()}
          stroke={tone("fit")}
          strokeWidth={0.7}
          strokeDasharray={view.drawn.line ? "3 1.5" : undefined}
          data-graph="line"
        />
      )}
      {view.triangle && triangleC && (
        <g data-graph="triangle">
          <polygon
            points={[view.triangle.a, triangleC, view.triangle.b]
              .map(paperOf)
              .map((p) => `${p.x},${p.y}`)
              .join(" ")}
            fill={mono ? "none" : tone("triangle")}
            fillOpacity={0.1}
            stroke={tone("triangle")}
            strokeWidth={0.5}
            strokeDasharray="2 1.2"
          />
          <g fontFamily="var(--font-mono)" fontSize={5} fill={tone("triangle")}>
            {(
              [
                ["A", view.triangle.a, -5, -2],
                ["B", view.triangle.b, 2, -2],
                ["C", triangleC, 2, 5],
              ] as const
            ).map(([name, p, dx, dy]) => {
              const q = paperOf(p);
              return (
                <text key={name} x={q.x + dx} y={q.y + dy}>
                  {name}
                </text>
              );
            })}
          </g>
        </g>
      )}
      {worst && view.plotted.length > 1 && (
        <g stroke={tone("triangle")} strokeWidth={0.5} data-graph="worst-lines">
          {(
            [
              [worst.steepest, "3 2"],
              [worst.leastSteep, "1 2"],
            ] as const
          ).map(([l, dash]) => {
            const xs = view.plotted.map((p) => p.x);
            const lo = Math.min(...xs);
            const hi = Math.max(...xs);
            const a = paperOf({ x: lo, y: l.slope * lo + l.intercept });
            const b = paperOf({ x: hi, y: l.slope * hi + l.intercept });
            return <line key={dash} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeDasharray={dash} />;
          })}
        </g>
      )}
      {bars && (
        <g stroke={tone("label")} strokeWidth={0.35} data-graph="error-bars">
          {view.plotted.map((p) => {
            const bar = bars.get(p.row);
            if (!bar) return null;
            const top = paperOf({ x: p.x, y: p.y + bar.dy });
            const bottom = paperOf({ x: p.x, y: p.y - bar.dy });
            const left = paperOf({ x: p.x - bar.dx, y: p.y });
            const right = paperOf({ x: p.x + bar.dx, y: p.y });
            return (
              <g key={p.row}>
                {bar.dy > 0 && (
                  <path
                    d={`M${top.x} ${top.y}V${bottom.y}M${top.x - 1} ${top.y}h2M${bottom.x - 1} ${bottom.y}h2`}
                  />
                )}
                {bar.dx > 0 && (
                  <path
                    d={`M${left.x} ${left.y}H${right.x}M${left.x} ${left.y - 1}v2M${right.x} ${right.y - 1}v2`}
                  />
                )}
              </g>
            );
          })}
        </g>
      )}
      <g stroke={tone("point")} strokeWidth={0.6} data-graph="points">
        {view.plotted.map((p) => {
          const q = paperOf(p);
          return (
            <g key={p.row} data-row={p.row}>
              <line x1={q.x - 1.5} y1={q.y - 1.5} x2={q.x + 1.5} y2={q.y + 1.5} />
              <line x1={q.x - 1.5} y1={q.y + 1.5} x2={q.x + 1.5} y2={q.y - 1.5} />
              {flaggedRows.has(p.row) && (
                <circle
                  cx={q.x}
                  cy={q.y}
                  r={3.2}
                  fill="none"
                  stroke={tone("label")}
                  strokeDasharray="1 0.8"
                  strokeWidth={0.4}
                />
              )}
            </g>
          );
        })}
      </g>
    </>
  );
}

/** The drawing's viewBox for a sheet as it lies. */
export const graphViewBox = (sheet: Pick<Sheet, "landscape">, margin?: typeof MARGIN) => {
  const v = graphBox(sheet, margin);
  return `${v.x} ${v.y} ${v.w} ${v.h}`;
};
