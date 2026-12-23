"use client";

import {
  divisionsOf,
  fromMm,
  heading,
  lineLean,
  mmFromLine,
  onLineAt,
  onPaper,
  plotMiss,
  scalesAround,
  SHEET,
  sheetSize,
  snapMm,
  suggestAxis,
  suggestTriangle,
  worstLines,
  type Axis,
  type DesignColumn,
  type DrawnLine,
  type Finding,
  type PlottedPoint,
  type Point,
} from "@pa/analysis";
import { type GraphCommand, type GraphState } from "@pa/engine";
import { t } from "@pa/i18n";
import "@pa/i18n/desk";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import {
  CheckIcon,
  EraserIcon,
  RotateCwSquareIcon,
  SearchIcon,
  TriangleAlertIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
} from "@pa/ui/icons";
import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

import {
  fmt,
  graphBox,
  GraphDrawing,
  plottedRight,
  read,
  svgY,
  type GraphView,
} from "./graph-sheet";
import { InGuide } from "./guide-slot";
import { msg } from "./message";

/**
 * An axis heading "symbol/unit" split at its last slash, so a symbol with a slash in it keeps it:
 * "1/T/°C⁻¹" is 1/T in °C⁻¹. A heading with no slash is a symbol with no unit.
 */
const splitAt = (h: string) => h.lastIndexOf("/");
const symbolOf = (h: string) => (splitAt(h) > 0 ? h.slice(0, splitAt(h)) : h);
const unitOf = (h: string) => (splitAt(h) > 0 ? h.slice(splitAt(h) + 1) : "");

type Tool = "plot" | "line" | "triangle";

/** Tighter round the paper than a printed graph, so its squares are as large as the stage allows. */
const STAGE_MARGIN = { left: 24, top: 8, right: 6, bottom: 16 };
/** The magnifier shows this much of the paper across, mm: one of its 2 cm squares. */
const LOUPE_MM = 20;

/** The buttons a finger moves the cross and the line with: half a small square at a press. */
const MOVES = [
  ["left", ChevronLeftIcon, [-1, 0]],
  ["up", ChevronUpIcon, [0, 1]],
  ["down", ChevronDownIcon, [0, -1]],
  ["right", ChevronRightIcon, [1, 0]],
] as const;

/** "2 small squares", as a student counts them. */
const squares = (n: number) =>
  n === 0.5 ? t("graph.miss.half") : n === 1 ? t("graph.miss.one") : t("graph.miss.many", { n });

/** How far out a cross is: "2 small squares too far right and 1 small square too low". */
function missInWords({ right, up }: { right: number; up: number }): string {
  const across =
    right && msg(`graph.miss.${right > 0 ? "right" : "left"}`, { n: squares(Math.abs(right)) });
  const along = up && msg(`graph.miss.${up > 0 ? "high" : "low"}`, { n: squares(Math.abs(up)) });
  return across && along ? t("graph.miss.and", { a: across, b: along }) : across || along || "";
}

/** How far an arrow key moves on the paper, mm: half a small square, or 1 cm with Shift. */
function arrow(e: ReactKeyboardEvent): readonly [number, number] | undefined {
  const step = e.shiftKey ? 10 : SHEET.squareMm / 2;
  const moves: Record<string, readonly [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, step],
    ArrowDown: [0, -step],
  };
  return moves[e.key];
}

const segment = (on: boolean) =>
  cn(
    "h-9 flex-1 px-2.5 text-sm font-medium",
    on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
  );
const field = "h-9 border border-input bg-background px-2 text-sm text-foreground";

/**
 * Step 5, Plot (redesign board, ADR 0058): the WAEC graph sheet fills the stage and its tools are in
 * the guide. The student always plots, whatever the help level. At Auto the lab takes them point by
 * point, says how far out a cross is and which end of a line to move, and does not take a cross in
 * the wrong place; at Check my work a cross stays where it was put, and is checked. "Draw it for me"
 * is there for whoever is stuck, except in an exam.
 */
export function GraphPanel({
  state,
  view,
  data,
  headings,
  numericColumns,
  flaggedRows,
  partFindings,
  assist,
  showChecks,
  canAsk,
  onRun,
  latest,
  below,
  bars,
  worstLinesOffered = true,
}: {
  state: GraphState;
  view: GraphView;
  data: readonly PlottedPoint[];
  headings: { x: string; y: string };
  numericColumns: readonly DesignColumn[];
  flaggedRows: ReadonlySet<string>;
  /** The findings for each part of the graph, shown at Check my work. */
  partFindings: Record<"scale" | "points" | "line" | "triangle", Finding[]>;
  /** Auto: the lab leads the student through the graph. */
  assist: boolean;
  /** Check my work: each part is checked once it is drawn. */
  showChecks: boolean;
  /** Whether the lab may show where a point goes, or draw it (never in an exam). */
  canAsk: boolean;
  onRun: (commands: GraphCommand[]) => Promise<void>;
  /** The graph including changes still being saved, so quick changes build on each other. */
  latest: () => GraphState;
  /** The coach's cards, at the top of the guide's part. */
  below: ReactNode;
  /** The uncertainty layer's error bars by row, in the axes' units, drawn at true size. */
  bars?: ReadonlyMap<string, { dx: number; dy: number }> | undefined;
  /** Whether the worst lines can be drawn: not on a curve (the hot solid's θ against t). */
  worstLinesOffered?: boolean;
}) {
  const [showWorst, setShowWorst] = useState(false);
  const [chosen, setChosen] = useState<Tool>();
  const [target, setTarget] = useState<string>();
  const [pending, setPending] = useState<Point>();
  const [cursor, setCursor] = useState({ x: 100, y: 100 });
  const [showCursor, setShowCursor] = useState(false);
  const [magnify, setMagnify] = useState(true);
  // On a touch screen a small square is narrower than a fingertip: the cross waits where the finger
  // left it, to be moved by the buttons and then put down, and so do the ends of the line.
  const [finger, setFinger] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches,
  );
  const [waiting, setWaiting] = useState(false);
  const [end, setEnd] = useState<"left" | "right">("left");
  const [guided, setGuided] = useState(false);
  const [said, setSaid] = useState<{ text: string; kind: "ok" | "no" }>();
  /** Tries at the point being plotted: at the second miss the guide lines come by themselves. */
  const [misses, setMisses] = useState(0);
  /** The line as an end of it is dragged, before it is let go. */
  const [dragged, setDragged] = useState<DrawnLine>();
  const [mono, setMono] = useState(() => {
    try {
      return window.localStorage.getItem("pa:graph-colours") === "mono";
    } catch {
      return false;
    }
  });
  const ink = useId();
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [loupeAt, setLoupeAt] = useState<{ left: number; top: number }>();
  const { sheet } = view;
  const { widthMm, heightMm } = sheetSize(sheet);
  const box = graphBox(sheet, STAGE_MARGIN);
  const curve = view.worked.line === undefined && data.length >= 2;
  const needsTriangle = view.worked.triangle !== undefined;
  const tone = (part: string) => `var(--pa-graph-${mono ? "mono-" : ""}${part})`;
  const checks = assist || showChecks;

  const chooseMono = (next: boolean) => {
    setMono(next);
    try {
      window.localStorage.setItem("pa:graph-colours", next ? "mono" : "colour");
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  };

  // Led by the lab, a cross left behind by a reading taken again is asked for again.
  const placed = (d: PlottedPoint) =>
    assist ? plottedRight(view, d) : view.plotted.some((p) => p.row === d.row);
  const left = data.filter((d) => !placed(d));
  const nextRow = left.find((d) => d.row === target) ?? left[0];
  // The tool follows the work: the points, then the line, then the triangle. A student who picks
  // one themselves keeps it until they have used it.
  const tool: Tool =
    chosen ??
    (nextRow || curve
      ? "plot"
      : !view.line || assist || !needsTriangle || view.triangle
        ? "line"
        : "triangle");
  const line = dragged ?? view.line;
  const lean = view.line && checks && !nextRow ? lineLean(sheet, data, view.line) : undefined;

  const value = (mm: Point): Point => ({
    x: Number(fromMm(sheet.x, mm.x).toPrecision(6)),
    y: Number(fromMm(sheet.y, mm.y).toPrecision(6)),
  });
  // The student's own axes are saved the first time they mark the sheet.
  const withAxes = (commands: GraphCommand[]): GraphCommand[] =>
    latest().sheet ? commands : [{ type: "set-axes", sheet }, ...commands];
  /** A level line through the middle of the crosses: where to start turning it from. */
  const firstLine = (): DrawnLine => {
    const mm = data.map((d) => onPaper(sheet, d));
    const y = snapMm(mm.reduce((sum, p) => sum + p.y, 0) / mm.length);
    const xs = mm.map((p) => p.x);
    const clamp = (x: number) => Math.min(widthMm, Math.max(0, snapMm(x)));
    return {
      from: value({ x: clamp(Math.min(...xs) - 5), y }),
      to: value({ x: clamp(Math.max(...xs) + 5), y }),
    };
  };
  /** Draw a line, and at Auto the triangle on it once it is the right one. */
  const drawLine = (next: DrawnLine): GraphCommand[] => [
    { type: "draw-line", line: next },
    ...(latest().triangle ? [{ type: "erase-triangle" } as const] : []),
    ...(assist && needsTriangle && !lineLean(sheet, data, next)
      ? [
          {
            type: "draw-triangle",
            triangle: suggestTriangle(sheet, next, data),
            byLab: true,
          } as const,
        ]
      : []),
  ];

  const settled = () => {
    setTarget(undefined);
    setMisses(0);
    setGuided(false);
    setChosen(undefined);
  };
  const pick = (mm: Point) => {
    const at = value(mm);
    setWaiting(false);
    if (finger) setShowCursor(false);
    if (tool === "plot") {
      if (!nextRow) return;
      const miss = checks ? plotMiss(sheet, at, nextRow) : undefined;
      if (miss) setSaid({ text: t("graph.miss", { how: missInWords(miss) }), kind: "no" });
      if (miss && assist) {
        setMisses(misses + 1);
        if (misses >= 1) setGuided(true);
        // A cross that is not taken stays, so a finger can move it from where it is.
        setWaiting(waiting);
        if (waiting) setShowCursor(true);
        return;
      }
      const last = left.length === 1;
      if (!miss)
        setSaid(
          checks
            ? {
                text: last ? t("graph.allRight", { n: data.length }) : t("graph.right"),
                kind: "ok",
              }
            : undefined,
        );
      void onRun(
        withAxes([
          { type: "plot", point: { row: nextRow.row, ...at } },
          // Led by the lab, the line is laid across the crosses, level: the student turns it.
          ...(last && assist && !curve && !latest().line ? drawLine(firstLine()) : []),
        ]),
      );
      settled();
    } else if (tool === "line") {
      if (!pending) setPending(at);
      else if (at.x !== pending.x) {
        void onRun(withAxes(drawLine({ from: pending, to: at })));
        setPending(undefined);
        setChosen(undefined);
        setSaid(undefined);
      }
    } else {
      // A corner picked close to the line goes on it, as a student's pencil would.
      const onIt =
        view.line && mmFromLine(sheet, at, view.line) <= 2 ? onLineAt(view.line, at.x) : at;
      if (!pending) setPending(onIt);
      else if (onIt.x !== pending.x) {
        void onRun(withAxes([{ type: "draw-triangle", triangle: { a: pending, b: onIt } }]));
        setPending(undefined);
        setChosen(undefined);
      }
    }
  };
  // Led by the lab, the line is turned by its ends, not drawn again by two presses.
  const picks = tool === "plot" ? nextRow !== undefined : !(assist && view.line);

  const toMm = (clientX: number, clientY: number): Point | undefined => {
    const r = svg.current?.getBoundingClientRect();
    if (!r?.width) return undefined;
    const x = box.x + ((clientX - r.left) / r.width) * box.w;
    const y = heightMm - (box.y + ((clientY - r.top) / r.height) * box.h);
    // A press just over the edge (a point on the axis itself) still counts, at the edge: 2 mm of
    // the paper, or a fingertip's half width.
    const edge = finger ? Math.max(2, (16 / r.width) * box.w) : 2;
    if (x < -edge || x > widthMm + edge || y < -edge || y > heightMm + edge) return undefined;
    const clamp = (v: number, max: number) => Math.min(max, Math.max(0, snapMm(v)));
    return { x: clamp(x, widthMm), y: clamp(y, heightMm) };
  };
  /** Put the cross somewhere, with the magnifier beside it and never over it. */
  const aim = (mm: Point) => {
    setCursor(mm);
    setShowCursor(true);
    const r = svg.current?.getBoundingClientRect();
    const s = stage.current?.getBoundingClientRect();
    if (!r?.width || !s) return;
    const size = s.width < 640 ? 140 : 210;
    const x = r.left - s.left + ((mm.x - box.x) / box.w) * r.width;
    const y = r.top - s.top + ((heightMm - mm.y - box.y) / box.h) * r.height;
    setLoupeAt({
      left: x + 24 + size > s.width ? Math.max(4, x - size - 24) : x + 24,
      top: Math.max(4, y - size - 16),
    });
  };

  // A mouse puts the cross down where it is pressed. A finger covers the paper, so on a touch screen
  // it goes down when the finger lifts, and the magnifier shows where that is.
  const pressed = useRef(false);
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const mm = toMm(e.clientX, e.clientY);
    if (!mm) return;
    pressed.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setFinger(e.pointerType === "touch");
    if (picks) aim(mm);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!pressed.current) return;
    pressed.current = false;
    const mm = toMm(e.clientX, e.clientY);
    if (!mm || !picks) return;
    if (e.pointerType === "touch") {
      aim(mm);
      setWaiting(true);
      return;
    }
    if (e.pointerType !== "mouse") setShowCursor(false);
    pick(mm);
  };
  const moveCross = (by: readonly [number, number]) =>
    aim({
      x: Math.min(widthMm, Math.max(0, cursor.x + by[0])),
      y: Math.min(heightMm, Math.max(0, cursor.y + by[1])),
    });

  /** Move one end of the line while it is held, then keep it when it is let go. */
  const holdEnd = (which: "from" | "to") => (e: ReactPointerEvent<SVGGElement>) => {
    if (!line || e.button !== 0) return;
    e.stopPropagation();
    setFinger(e.pointerType === "touch");
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    let next = line;
    const move = (ev: PointerEvent) => {
      const mm = toMm(ev.clientX, ev.clientY);
      if (!mm) return;
      const at = value(mm);
      if (at.x === line[which === "from" ? "to" : "from"].x) return;
      next = { ...line, [which]: at };
      setDragged(next);
      aim(mm);
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      setShowCursor(false);
      setDragged(undefined);
      if (next !== line) void onRun(withAxes(drawLine(next)));
      setEnd(next[which].x <= next[which === "from" ? "to" : "from"].x ? "left" : "right");
      setSaid(undefined);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  };
  const moveEnd = (which: "from" | "to", by: readonly [number, number]) => {
    const now = latest().line ?? view.line;
    if (!now) return;
    const mm = onPaper(sheet, now[which]);
    const at = value({
      x: Math.min(widthMm, Math.max(0, snapMm(mm.x + by[0]))),
      y: Math.min(heightMm, Math.max(0, snapMm(mm.y + by[1]))),
    });
    if (at.x === now[which === "from" ? "to" : "from"].x) return;
    setSaid(undefined);
    void onRun(withAxes(drawLine({ ...now, [which]: at })));
  };
  const nudge = (which: "from" | "to") => (e: ReactKeyboardEvent) => {
    const by = arrow(e);
    if (!by || !line) return;
    e.preventDefault();
    e.stopPropagation();
    moveEnd(which, by);
  };

  const onKey = (e: ReactKeyboardEvent) => {
    const by = arrow(e);
    if (by) {
      e.preventDefault();
      moveCross(by);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (picks) pick(cursor);
    } else if (e.key === "Escape") setPending(undefined);
  };

  const rubOut = () => {
    setPending(undefined);
    setSaid(undefined);
    // What was drawn last goes first: the triangle, the line, then the crosses one by one. A tool
    // the student picked rubs out its own marks.
    const what: Tool =
      chosen ?? (view.triangle && !assist ? "triangle" : view.line ? "line" : "plot");
    if (what === "triangle" && state.triangle) void onRun([{ type: "erase-triangle" }]);
    else if (what === "line" && state.line) void onRun([{ type: "erase-line" }]);
    else {
      const row = state.plotted.some((p) => p.row === target) ? target : state.plotted.at(-1)?.row;
      if (row) void onRun([{ type: "unplot", row }]);
    }
    setTarget(undefined);
  };

  /** Finish what is left, correctly, and mark it as the lab's. */
  const forMe = () => {
    const points = data.filter((d) => {
      const p = view.plotted.find((x) => x.row === d.row);
      return !p || plotMiss(sheet, p, d) !== undefined;
    });
    const best = view.worked.line;
    const redraw = best && (!view.line || lineLean(sheet, data, view.line) !== undefined);
    const on = redraw ? best : view.line;
    void onRun(
      withAxes([
        ...points.map((point) => ({ type: "plot", point, byLab: true }) as const),
        ...(redraw ? [{ type: "draw-line", line: best, byLab: true } as const] : []),
        ...(on && needsTriangle && (redraw || !view.triangle)
          ? [
              {
                type: "draw-triangle",
                triangle: suggestTriangle(sheet, on, data),
                byLab: true,
              } as const,
            ]
          : []),
      ]),
    );
    setPending(undefined);
    setSaid(undefined);
    settled();
  };

  const setAxis = (which: "x" | "y", change: (prev: Axis) => Axis) => {
    const saved = latest();
    const base = saved.sheet ?? sheet;
    const axis = change(base[which]);
    const next = { ...base, [which]: axis };
    const columnChanged = axis.column !== base[which].column;
    void onRun([
      // A different quantity on an axis starts the graph again: the old marks mean nothing.
      ...(columnChanged
        ? [
            ...saved.plotted.map((p) => ({ type: "unplot" as const, row: p.row })),
            { type: "erase-line" as const },
          ]
        : []),
      { type: "set-axes", sheet: next },
    ]);
  };
  /** Turned, the paper has other numbers of divisions, so each axis takes the scale that fits. */
  const turn = () => {
    const landscape = !sheet.landscape;
    const n = divisionsOf({ landscape });
    const fit = (which: "x" | "y") => {
      const ends = view.worked.line
        ? [view.worked.line.from[which], view.worked.line.to[which]]
        : [];
      const zero = sheet[which].start <= 0 ? [0] : [];
      return suggestAxis(
        sheet[which].column,
        [...data.map((p) => p[which]), ...ends, ...zero],
        n[which],
      );
    };
    void onRun([
      {
        type: "set-axes",
        sheet: { x: fit("x"), y: fit("y"), ...(landscape ? { landscape } : {}) },
      },
    ]);
  };

  const quantity = (axis: "x" | "y", v: number) =>
    `${symbolOf(headings[axis])} = ${read(sheet[axis], v)} ${unitOf(headings[axis])}`.trim();
  const square = (axis: "x" | "y") =>
    `${Number((sheet[axis].per2cm / 10).toPrecision(6))} ${unitOf(headings[axis])}`.trim();

  // The one thing to do now.
  const task = !data.length
    ? t("lab.graph.noPoints")
    : tool === "plot" && nextRow
      ? t("graph.task.point", {
          n: data.findIndex((d) => d.row === nextRow.row) + 1,
          of: data.length,
          x: quantity("x", nextRow.x),
          y: quantity("y", nextRow.y),
        })
      : curve
        ? t("graph.task.curve")
        : tool === "triangle"
          ? t(pending ? "lab.graph.triangleStarted" : "lab.graph.triangleHow")
          : !view.line || pending
            ? t(pending ? "lab.graph.lineStarted" : "lab.graph.lineHow")
            : checks && !lean
              ? `${t("graph.task.good")} ${view.triangle ? t("graph.task.triangle") : ""}`.trim()
              : t("graph.task.line");
  const good =
    checks && !nextRow && data.length > 0 && !pending && (curve || (!!view.line && !lean));
  // What the lab says about the last cross, then which end of the line to move.
  const notes = [
    ...(said ? [said] : []),
    ...(lean && !dragged && tool === "line" && !pending
      ? [{ text: msg(`graph.lean.${lean.end}.${lean.too}`), kind: "no" as const }]
      : []),
  ];
  const cursorValue = value(cursor);

  const axisForm = (which: "x" | "y") => {
    const axis = sheet[which];
    const values = data.map((p) => p[which]);
    const lo = values.length ? Math.min(...values) : 0;
    const scales = scalesAround(
      (Math.max(...values, lo + 1) - lo) / divisionsOf(sheet)[which] || 1,
      9,
    );
    const base = Math.floor(lo / axis.per2cm + 1e-9);
    // Round before removing repeats: (base - k) × 0.2 can land a hair away from 0.6, and two
    // options with the same value would share a React key.
    const round = (v: number) => Number(v.toPrecision(10));
    const start = round(axis.start);
    const starts = [
      ...new Set(
        [0, ...Array.from({ length: 6 }, (_, k) => (base - k) * axis.per2cm), axis.start].map(
          round,
        ),
      ),
    ]
      .filter((v) => v <= lo + 1e-9 || v === start)
      .sort((a, b) => a - b);
    return (
      <fieldset className="flex flex-wrap items-end gap-2">
        <legend className="mb-1 text-xs text-muted-foreground">
          {which === "x" ? t("lab.graph.axisX") : t("lab.graph.axisY")}
        </legend>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t("lab.graph.column")}
          <select
            className={cn(field, "font-mono")}
            value={axis.column}
            onChange={(e) => {
              const column = e.target.value;
              const pts = data.length ? data.map((p) => p[which]) : [0, 1];
              setAxis(which, () => suggestAxis(column, [0, ...pts], divisionsOf(sheet)[which]));
            }}
          >
            {numericColumns.map((c) => (
              <option key={c.id} value={c.id}>
                {heading(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t("lab.graph.per2cm")}
          <select
            className={cn(field, "font-mono")}
            value={axis.per2cm}
            onChange={(e) => {
              const per2cm = Number(e.target.value);
              setAxis(which, (prev) => ({
                ...prev,
                per2cm,
                start: Number((Math.floor(prev.start / per2cm + 1e-9) * per2cm).toPrecision(10)),
              }));
            }}
          >
            {[...new Set([...scales, axis.per2cm].map((v) => Number(v.toPrecision(10))))]
              .sort((a, b) => a - b)
              .map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t("lab.graph.start")}
          <select
            className={cn(field, "font-mono")}
            value={start}
            onChange={(e) => {
              const start = Number(e.target.value);
              setAxis(which, (prev) => ({ ...prev, start }));
            }}
          >
            {starts.map((s) => (
              <option key={s} value={s}>
                {fmt(axis, s)}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
    );
  };

  // The steepest and least steep lines through the error bars, when the student asks for them.
  const barred = bars
    ? view.plotted.flatMap((p) => {
        const b = bars.get(p.row);
        return b ? [{ x: p.x, y: p.y, dx: b.dx, dy: b.dy }] : [];
      })
    : [];
  const worst =
    showWorst && barred.length >= 2 && new Set(barred.map((p) => p.x)).size >= 2
      ? worstLines(barred)
      : undefined;

  const paperOf = (p: Point) => {
    const q = onPaper(sheet, p);
    return { x: q.x, y: svgY(sheet, q.y) };
  };
  const guideTo = guided && canAsk && tool === "plot" && nextRow ? paperOf(nextRow) : undefined;
  const shownView = dragged ? { ...view, line: dragged, triangle: undefined } : view;
  // The line carried on past its ends, faintly, across the whole sheet: where it meets the axes.
  const across = line && {
    a: paperOf(onLineAt(line, fromMm(sheet.x, 0))),
    b: paperOf(onLineAt(line, fromMm(sheet.x, widthMm))),
  };
  const grips = tool === "line" && line && !pending;
  const loupe = magnify && showCursor && (picks || dragged) ? loupeAt : undefined;
  const cross = { x: cursor.x, y: svgY(sheet, cursor.y) };

  return (
    <section
      aria-label={t("lab.graph.label")}
      data-graph-stage={sheet.landscape ? "landscape" : "upright"}
      className="flex min-h-0 w-full min-w-0 flex-1 flex-col"
    >
      <div
        ref={stage}
        className="relative flex min-h-0 flex-1 items-center justify-center md:[container-type:size]"
        style={{ background: tone("paper"), color: tone("label") }}
      >
        <svg
          ref={svg}
          viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
          role="application"
          tabIndex={0}
          aria-label={t("lab.graph.sheetLabel", {
            plotted: view.plotted.length,
            total: data.length,
          })}
          aria-describedby="graph-status"
          className={cn(
            "block h-auto w-full select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:w-[min(100cqw,calc(100cqh*var(--paper-shape)))]",
            picks ? "touch-none cursor-crosshair" : "cursor-default",
          )}
          style={{ "--paper-shape": box.w / box.h } as CSSProperties}
          onKeyDown={onKey}
          onFocus={(e) => e.target === svg.current && picks && !finger && aim(cursor)}
          onBlur={() => !waiting && setShowCursor(false)}
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => (pressed.current = false)}
          onPointerMove={(e) => {
            const mm = dragged ? undefined : toMm(e.clientX, e.clientY);
            if (mm && picks && (e.pointerType === "mouse" || pressed.current)) aim(mm);
          }}
          onPointerLeave={() => {
            if (!pressed.current && !waiting)
              setShowCursor(document.activeElement === svg.current && picks);
          }}
        >
          <clipPath id={`${ink}-paper`}>
            <rect x={0} y={0} width={widthMm} height={heightMm} />
          </clipPath>
          <g id={ink}>
            <GraphDrawing
              view={shownView}
              headings={headings}
              mono={mono}
              flaggedRows={flaggedRows}
              {...(bars ? { bars } : {})}
              {...(worst ? { worst } : {})}
            />
            {across && (
              <line
                x1={across.a.x}
                y1={across.a.y}
                x2={across.b.x}
                y2={across.b.y}
                clipPath={`url(#${ink}-paper)`}
                stroke={tone("fit")}
                strokeWidth={0.4}
                strokeOpacity={0.45}
                data-graph="carried-on"
              />
            )}
            {pending && (
              <circle
                data-graph="begun"
                cx={paperOf(pending).x}
                cy={paperOf(pending).y}
                r={1.2}
                fill={tone("fit")}
              />
            )}
            {guideTo && (
              <g data-graph="guide" fill="none" stroke={tone("triangle")} strokeWidth={0.7}>
                <path d={`M${guideTo.x} ${heightMm}V${guideTo.y}H0`} strokeDasharray="2.5 1.8" />
                <circle data-graph="target" cx={guideTo.x} cy={guideTo.y} r={3} />
              </g>
            )}
          </g>
          {showCursor && picks && (
            <g stroke={tone("frame")} strokeWidth={0.25} pointerEvents="none" data-graph="cursor">
              <line x1={cross.x} y1={0} x2={cross.x} y2={heightMm} />
              <line x1={0} y1={cross.y} x2={widthMm} y2={cross.y} />
            </g>
          )}
          {grips &&
            (["from", "to"] as const).map((which) => {
              const end = line[which];
              const q = paperOf(end);
              const isLeft = end.x <= line[which === "from" ? "to" : "from"].x;
              return (
                <g
                  key={which}
                  role="slider"
                  tabIndex={0}
                  data-line-end={isLeft ? "left" : "right"}
                  aria-label={t(isLeft ? "graph.end.left" : "graph.end.right")}
                  aria-orientation="vertical"
                  aria-valuenow={Number(end.y.toPrecision(6))}
                  aria-valuetext={t("graph.end.at", {
                    x: quantity("x", end.x),
                    y: quantity("y", end.y),
                  })}
                  className="touch-none cursor-move focus-visible:outline-2 focus-visible:outline-ring"
                  onPointerDown={holdEnd(which)}
                  onKeyDown={nudge(which)}
                >
                  <circle cx={q.x} cy={q.y} r={7} fill="transparent" />
                  <circle
                    cx={q.x}
                    cy={q.y}
                    r={3.4}
                    fill={tone("fit")}
                    fillOpacity={0.25}
                    stroke={tone("fit")}
                    strokeWidth={0.7}
                  />
                </g>
              );
            })}
        </svg>
        {loupe && (
          // The paper round the cross, enlarged: the same drawing, so it can never differ.
          <svg
            aria-hidden
            data-loupe
            viewBox={`${cross.x - LOUPE_MM / 2} ${cross.y - LOUPE_MM / 2} ${LOUPE_MM} ${LOUPE_MM}`}
            className="pointer-events-none absolute z-10 size-[140px] overflow-hidden rounded-full border-2 shadow-xl md:size-[210px]"
            style={{ ...loupe, background: tone("paper"), borderColor: tone("label") }}
          >
            <use href={`#${ink}`} />
            <path
              d={`M${cross.x - LOUPE_MM / 2} ${cross.y}h${LOUPE_MM}M${cross.x} ${cross.y - LOUPE_MM / 2}v${LOUPE_MM}`}
              stroke={tone("fit")}
              strokeWidth={0.12}
            />
          </svg>
        )}
      </div>

      {finger && (picks || grips) && (
        <div
          role="group"
          aria-label={t("graph.finger.label")}
          data-finger={waiting ? "cross" : grips ? "line" : "paper"}
          className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-t border-border bg-background px-3 py-2"
        >
          {/* What the lab says, again: on a phone the guide that says it is below the screen. */}
          <p
            aria-hidden
            className={cn(
              "m-0 w-full text-center text-sm md:hidden",
              notes.some((n) => n.kind === "no") && "text-warn",
            )}
          >
            {notes.find((n) => n.kind === "no")?.text ?? task}
          </p>
          {waiting || !grips ? (
            <>
              {MOVES.map(([way, Icon, by]) => (
                <Button
                  key={way}
                  variant="outline"
                  size="icon"
                  className="size-11"
                  disabled={!waiting}
                  aria-label={msg(`graph.finger.${way}`)}
                  onClick={() => moveCross(by)}
                >
                  <Icon aria-hidden />
                </Button>
              ))}
              <Button className="min-h-11" disabled={!waiting} onClick={() => pick(cursor)}>
                {t("graph.finger.put")}
              </Button>
              {!waiting && (
                <span className="w-full text-center text-xs text-muted-foreground">
                  {t("graph.finger.touch")}
                </span>
              )}
            </>
          ) : (
            <>
              {(["left", "right"] as const).map((side) => (
                <Button
                  key={side}
                  variant={end === side ? "default" : "outline"}
                  className="min-h-11"
                  aria-pressed={end === side}
                  onClick={() => setEnd(side)}
                >
                  {t(`graph.finger.end.${side}`)}
                </Button>
              ))}
              {MOVES.filter(([way]) => way === "up" || way === "down").map(([way, Icon, by]) => (
                <Button
                  key={way}
                  variant="outline"
                  size="icon"
                  className="size-11"
                  aria-label={msg(`graph.finger.${way}`)}
                  onClick={() =>
                    line &&
                    moveEnd((end === "left") === line.from.x <= line.to.x ? "from" : "to", by)
                  }
                >
                  <Icon aria-hidden />
                </Button>
              ))}
            </>
          )}
        </div>
      )}

      <InGuide>
        {below}
        <p
          id="graph-status"
          role="status"
          data-graph-task={good ? "done" : tool}
          className={cn(
            "m-0 border px-3.5 py-2.5 text-sm",
            good
              ? "border-ok"
              : assist
                ? "border-primary bg-accent-wash"
                : "border-border bg-background",
          )}
        >
          {notes.map(({ text, kind }) => (
            <span
              key={text}
              data-graph-note={kind}
              className={cn("mb-1 block font-semibold", kind === "ok" ? "text-ok" : "text-warn")}
            >
              {text}
            </span>
          ))}
          {task}
        </p>
        <p className="sr-only" aria-live="polite">
          {showCursor
            ? t("lab.graph.cross", {
                x: `${symbolOf(headings.x)} = ${fmt(sheet.x, cursorValue.x)}`,
                y: `${symbolOf(headings.y)} = ${fmt(sheet.y, cursorValue.y)}`,
              })
            : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          {canAsk && nextRow && tool === "plot" && (
            <Button
              variant="outline"
              onClick={() => {
                setGuided(!guided);
                // On a phone the paper is above the guide, and may be out of sight.
                if (!guided) stage.current?.scrollIntoView({ block: "nearest" });
              }}
            >
              {t(guided ? "graph.hide" : "graph.show")}
            </Button>
          )}
          <Button
            variant="outline"
            disabled={!state.plotted.length && !state.line && !state.triangle}
            onClick={rubOut}
          >
            <EraserIcon aria-hidden />
            {t("lab.graph.rubOut")}
          </Button>
          {canAsk && data.length > 0 && !good && (
            <Button variant="outline" onClick={forMe}>
              {t("graph.forMe")}
            </Button>
          )}
        </div>
        {(view.drawn.plotted || view.drawn.line) && (
          <p className="text-sm text-soft">{t("graph.byLab")}</p>
        )}

        {data.length > 0 && (
          <table aria-label={t("lab.graph.points")} className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left font-mono text-muted-foreground">
                <th scope="col" className="border-b border-border py-1.5 pl-2 font-medium">
                  {headings.x}
                </th>
                <th scope="col" className="border-b border-border py-1.5 font-medium">
                  {headings.y}
                </th>
                <th scope="col" className="border-b border-border">
                  <span className="sr-only">{t("lab.graph.plotted")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {data.map((d, i) => {
                const done = placed(d);
                const now = tool === "plot" && nextRow?.row === d.row;
                return (
                  <tr
                    key={d.row}
                    data-point={i + 1}
                    className={cn("border-b border-border", now && "bg-raised")}
                  >
                    <td className="p-0">
                      <button
                        type="button"
                        aria-pressed={now}
                        disabled={done}
                        aria-label={t("lab.graph.point", {
                          row: i + 1,
                          x: read(sheet.x, d.x),
                          y: read(sheet.y, d.y),
                        })}
                        className="flex min-h-9 w-full items-center pl-2 text-left focus-visible:outline-2 focus-visible:outline-ring"
                        onClick={() => {
                          setChosen("plot");
                          // A line or triangle half drawn is let go, as the tool buttons do.
                          setPending(undefined);
                          setTarget(d.row);
                          setMisses(0);
                          setSaid(undefined);
                        }}
                      >
                        {read(sheet.x, d.x)}
                      </button>
                    </td>
                    <td>{read(sheet.y, d.y)}</td>
                    <td className="pr-2 text-right font-sans text-xs">
                      {flaggedRows.has(d.row) ? (
                        <span className="inline-flex items-center gap-1.5 text-warn">
                          <TriangleAlertIcon className="size-3.5" aria-hidden />
                          {t("lab.graph.plotted")}
                        </span>
                      ) : (
                        done && <span className="text-ok">{t("lab.graph.plotted")}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {!assist && !curve && (
          <div role="group" aria-label={t("lab.graph.tools")} className="flex border border-border">
            {(["plot", "line", "triangle"] as const)
              .filter((k) => k !== "triangle" || needsTriangle || view.triangle)
              .map((k, i) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tool === k}
                  className={cn(segment(tool === k), i > 0 && "border-l border-border")}
                  onClick={() => {
                    setChosen(k);
                    setPending(undefined);
                    setSaid(undefined);
                  }}
                >
                  {msg(`lab.graph.tool.${k}`)}
                </button>
              ))}
          </div>
        )}
        {view.triangle && !dragged && (
          <div className="flex flex-col gap-1 font-mono text-sm">
            {(
              [
                ["A", view.triangle.a],
                ["B", view.triangle.b],
                ["C", { x: view.triangle.b.x, y: view.triangle.a.y }],
              ] as const
            ).map(([name, p]) => (
              <span key={name}>
                {t("lab.graph.corner", { name, x: read(sheet.x, p.x), y: read(sheet.y, p.y) })}
              </span>
            ))}
          </div>
        )}
        {showChecks && (
          <div className="flex flex-col gap-1.5">
            <h3 className="text-sm font-semibold">{t("lab.graph.checks")}</h3>
            {(["scale", "points", "line", "triangle"] as const)
              .filter((part) => part !== "triangle" || needsTriangle || view.triangle)
              .filter((part) => part !== "line" || !curve)
              .map((part) => {
                const found = partFindings[part];
                const drawnYet =
                  part === "scale" ||
                  (part === "points"
                    ? state.plotted.length > 0
                    : part === "line"
                      ? !!state.line
                      : !!state.triangle);
                return (
                  <div key={part} className="flex items-start gap-2 text-sm">
                    {!drawnYet ? (
                      <span className="size-3.5" aria-hidden />
                    ) : found.length ? (
                      <TriangleAlertIcon
                        className="mt-0.5 size-3.5 shrink-0 text-warn"
                        aria-hidden
                      />
                    ) : (
                      <CheckIcon className="mt-0.5 size-3.5 shrink-0 text-ok" aria-hidden />
                    )}
                    <span>
                      <span className="font-medium">{msg(`lab.graph.part.${part}`)}: </span>
                      {!drawnYet
                        ? t("lab.graph.part.notYet")
                        : found.length
                          ? found.map((f) => msg(`${f.key}.title`, f.params)).join("; ")
                          : t("lab.graph.part.fine")}
                    </span>
                  </div>
                );
              })}
          </div>
        )}
        {bars && worstLinesOffered && (
          <label className="flex items-center gap-2 text-sm text-soft">
            <input
              type="checkbox"
              className="size-4"
              checked={showWorst}
              onChange={(e) => setShowWorst(e.target.checked)}
            />
            {t("lab.graph.worstLines")}
          </label>
        )}
        <details open={!assist} className="group border border-border bg-background">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring">
            {t("lab.graph.axes")}
            <ChevronDownIcon
              aria-hidden
              className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <div className="flex flex-col gap-3 px-3.5 pb-3.5">
            {axisForm("x")}
            {axisForm("y")}
            {view.drawn.sheet && (
              <span className="text-xs text-muted-foreground">{t("lab.graph.drawnForYou")}</span>
            )}
          </div>
        </details>
        <div role="group" aria-label={t("graph.paper")} className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={turn}>
            <RotateCwSquareIcon aria-hidden />
            {t("graph.turn")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={magnify}
            onClick={() => setMagnify((on) => !on)}
          >
            <SearchIcon aria-hidden />
            {t("graph.magnifier")}
          </Button>
          <div
            role="group"
            aria-label={t("lab.graph.colours")}
            className="flex flex-1 border border-border"
          >
            <button
              type="button"
              aria-pressed={!mono}
              className={segment(!mono)}
              onClick={() => chooseMono(false)}
            >
              {t("lab.graph.colour")}
            </button>
            <button
              type="button"
              aria-pressed={mono}
              className={cn(segment(mono), "border-l border-border whitespace-nowrap")}
              onClick={() => chooseMono(true)}
            >
              {t("lab.graph.mono")}
            </button>
          </div>
        </div>
        <p className="text-sm">
          <span className="font-semibold">
            {t("lab.graph.title", { x: symbolOf(headings.x), y: symbolOf(headings.y) })}
          </span>{" "}
          <span className="text-soft">
            {t("lab.graph.scale", {
              x: `${sheet.x.per2cm} ${unitOf(headings.x)}`.trim(),
              xs: symbolOf(headings.x),
              y: `${sheet.y.per2cm} ${unitOf(headings.y)}`.trim(),
              ys: symbolOf(headings.y),
            })}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {t("graph.square", { x: square("x"), y: square("y") })} {t("graph.keys")}
        </p>
      </InGuide>
    </section>
  );
}
