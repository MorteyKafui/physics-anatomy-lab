"use client";

import {
  fitLine,
  interceptSum,
  tableUncertainties,
  fillDerived,
  formatQuantity,
  parseTable,
  pointsFor,
  referenceLine,
  runRules,
  toTableView,
  type Finding,
  type Skill,
} from "@pa/analysis";
import {
  answersProjection,
  coach,
  coachIsOn,
  helpLevelFor,
  replay,
  STEPS,
  writeAnswer,
  type Advice,
  type HelpLevel,
  type Step,
} from "@pa/engine";
import {
  asLensReading,
  convergingLens,
  decideLensBench,
  decideLensSequence,
  GAUZE_REACH,
  LENS_ANALYSIS_RULES,
  LENS_BENCH_START,
  LENS_GRAPH_RULES,
  LENS_INSTRUMENTS,
  LENS_PLOT,
  LENS_PROCEDURE_RULES,
  LENS_ROWS,
  LENS_STANDARD_TABLE,
  LENS_TEMPLATES,
  type LensBenchCommand,
  lensBenchProjection,
  lensExpected,
  lensGuide,
  lensMoves,
  type LensReading,
  lensReadingData,
  lensReadingsIntoTable,
  onScale,
  plotsInverseVAgainstInverseU,
  readPosition,
  recordedPosition,
  screenImage,
  sharpScreenAt,
} from "@pa/experiments";
import { liveReadings } from "@pa/experiments/live-tiles";
import { LENS_LIVE } from "@pa/experiments/live-tiles-lens";
import { LENS_LESSON } from "@pa/experiments/lesson-lens";
import { LENS_FRAMES } from "@pa/experiments/step-frames-lens";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
// The lens copy is kept apart from the shared messages; this lab registers it.
import "@pa/i18n/converging-lens";
import { createRng, METRE_RULE, parallaxShift } from "@pa/instruments";
import { LogoLoader } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { TriangleAlertIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { LabelsButton } from "../bench-tools";
import { countTries, offersFix } from "../coach-tries";
import { graphColumnsFor, graphView, headingFor, lineAcrossAxes, useGraph } from "../graph-sheet";
import {
  AnswerLine,
  Calculator,
  GraphPanel,
  lazyPanel,
  QuoteLine,
  TableBuilder,
} from "../lazy-panels";
import { LabFrame, spokenStepFor } from "../lab-frame";
import { aboutLabsDrawing, lessonStep } from "../lesson-progress";
import { nextStepOf } from "../lab-steps";
import { CheckItem } from "../parts";
import {
  LENS_APPARATUS,
  lensShelfState,
  lettersFor,
  partName,
  SHELF_EVENT,
} from "../lens/shelf-state";
import { flagsFor, hasEntries, useTable } from "../table-builder";
import { showUncertainty } from "../uncertainty-format";
import { useMarkingRules } from "../use-marking-rules";
import { useLabSnapshots } from "../use-lab-snapshots";
import { useAttempt } from "../use-attempt";
import { useAudio } from "../use-audio";
import { useDeviceFlag } from "../drills/use-device-flag";
import { useUncertainties } from "../use-uncertainties";

/** Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): loaded after the bench. */
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-lens").then((m) => m.LENS_LABELS);

// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(() => import("../lens/bench").then((m) => m.LensBenchStage));
const CloseUp = lazyPanel(() => import("../lens/bench").then((m) => m.LensCloseUp), false);
const Meet = lazyPanel(() => import("../lens/meet").then((m) => m.LensMeet));
const Shelf = lazyPanel(() => import("../lens/shelf").then((m) => m.LensShelf));
// The scale-reading drill, before the first reading only.
const Drill = lazyPanel(() => import("../lens/drill").then((m) => m.LensScaleDrill));
const PreciseControl = lazyPanel(
  () => import("../precise-control").then((m) => m.PreciseControl),
  false,
);

const E = convergingLens;
const P = "experiments.converging-lens";
const L = "experiments.lens";
const METHOD = "screen";
const APPARATUS = LENS_APPARATUS[METHOD];
const LETTERS = lettersFor(METHOD);
const msg = (key: string, params?: Record<string, string | number>) =>
  hasMessage(key) ? t(key as MessageKey, params) : key;
const stepName = (s: Step) => t(`lab.steps.${s}` as MessageKey);
const cm = (m: number) => (m * 100).toFixed(1);
/** The first reading's object distance, m, as the question sets it. */
const FIRST_U = E.objectDistances[0];
const MM = 0.001;
/** How far off square-on an eye "from the side" looks at the scale, degrees. */
const SIDE_ANGLE = 30;
/** The step button that brings a value toward a target: the large step while it is that far off. */
const toward = (from: number, to: number | undefined, fine: number, coarse: number) => {
  if (to === undefined) return undefined;
  const d = to - from;
  if (Math.abs(d) < fine / 2) return undefined;
  return Math.sign(d) * (Math.abs(d) >= coarse - fine / 2 ? coarse : fine);
};
/** Brings an element that has just appeared into view (one function, so React calls it on mount only). */
const reveal = (el: HTMLElement | null) =>
  el?.scrollIntoView({ block: "nearest", behavior: "smooth" });

/** A live mistake on the bench, raised the moment it is made (the coach's rule id and its words). */
type LiveRule =
  "lens-blurred-image" | "lens-inside-focal-length" | "lens-scale-at-angle" | "lens-not-coaxial";
const LIVE_KEY: Record<LiveRule, string> = {
  "lens-blurred-image": `${P}.coach.blurred`,
  "lens-inside-focal-length": `${P}.coach.noImage`,
  "lens-scale-at-angle": `${P}.coach.angle`,
  "lens-not-coaxial": "findings.lens.notCoaxial",
};
const LIVE_SKILL: Record<LiveRule, Skill> = {
  "lens-blurred-image": "measurement",
  "lens-inside-focal-length": "apparatus",
  "lens-scale-at-angle": "measurement",
  "lens-not-coaxial": "apparatus",
};
const live = (rule: LiveRule, params: Record<string, string | number>): Finding => ({
  rule,
  severity: "warning",
  skill: LIVE_SKILL[rule],
  key: LIVE_KEY[rule],
  params,
});

/**
 * The converging lens lab (the approved board "The converging lens: finding the image"), to the
 * simple pendulum's standard: the Anatomy bench in real colour that zooms and pans, Meet the
 * apparatus, the shelf, a coach that marks a wrong action at once and can show or fix it, guided
 * measuring with precise controls, and the screen close up, the image blurred until it is sharp.
 * Exam mode runs the same lab with the coach off, against the clock.
 */
export function ConvergingLensScreen() {
  const handle = useAttempt(E.id);
  // Snapshots: the camera and C, and one for the notebook as each step is first finished.
  const snaps = useLabSnapshots(handle, LENS_PLOT);
  // The table and graph marking rules, loaded from Predict on.
  const { rules, waiting } = useMarkingRules(handle?.state.step);
  const [uncertain, setUncertain] = useUncertainties();
  const audio = useAudio();
  const [refusal, setRefusal] = useState<string>();
  const [advice, setAdvice] = useState<Advice[]>([]);
  const [checked, setChecked] = useState<string>();
  const [labels, setLabels] = useState(true);
  const [tries, setTries] = useState<Record<string, number>>({});
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<string>();
  // Done or skipped once on this device, the drill is not offered again (as in the pendulum).
  const [drillDone, markDrillDone] = useDeviceFlag(`drill:lab:${E.id}`);
  // Where the student's eye is as they read the scale: straight down, or from the side.
  const [eyeSide, setEyeSide] = useState(false);

  const bench = useMemo(
    () => (handle ? replay(lensBenchProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );
  const prediction = useMemo(() => {
    const e = handle?.events.findLast((x) => x.kind === "converging-lens.predict");
    const choice = (e?.data as { choice?: string } | null)?.choice;
    return choice === "rise" || choice === "fall" || choice === "same" ? choice : undefined;
  }, [handle]);
  const results = useTable(handle);
  const plot = useGraph(handle);
  const answers = useMemo(
    () => (handle ? replay(answersProjection, handle.attempt, handle.events) : {}),
    [handle],
  );
  const tools = useMemo(
    () => <LabelsButton on={labels} onToggle={() => setLabels((v) => !v)} />,
    [labels],
  );
  const consult = useCallback(
    async (findings: Finding[]) => {
      if (!handle) return;
      // A mistake on the bench is marked at once, with its reason (liveFloor "hint").
      const out = coach(handle.state, findings, "live", { liveFloor: "hint" });
      await handle.record(out.events);
      if (out.advice.length) {
        setAdvice(out.advice);
        setTries((now) =>
          countTries(
            now,
            out.advice.map((a) => a.finding.rule),
          ),
        );
      }
    },
    [handle],
  );

  if (!handle || !bench || waiting) {
    return <LogoLoader fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const stepIndex = STEPS.indexOf(state.step);
  const next = nextStepOf(handle.attempt.mode, state.step);
  const world = bench.world;
  const coachOn = coachIsOn(state);

  const act = async (command: LensBenchCommand) => {
    const d = decideLensBench(bench, command);
    if (!d.ok) {
      setRefusal(t(`${P}.refused.${d.reason}` as MessageKey));
      return false;
    }
    setRefusal(undefined);
    // The bench's own sounds: a saddle sliding on the bed, a small part set a millimetre.
    audio.sound(command.type === "move" ? "slide" : "tick");
    await handle.record(d.events);
    return true;
  };
  /** Several actions as one (the coach's fixes, reset): each decided after the ones before it. */
  const actAll = async (commands: LensBenchCommand[]) => {
    const { events } = decideLensSequence(bench, commands);
    setRefusal(undefined);
    if (events.length) audio.sound("slide");
    if (events.length) await handle.record(events);
  };
  const finishStep = async (open: readonly Finding[] = [], labs: readonly Finding[] = []) => {
    const snapshotThisStep = snaps.finishing();
    // What the lesson details tick from: the step, and any mistake still open as it is finished.
    await handle.dispatch({ type: "complete-step" }, [lessonStep(handle.state.step, open, labs)]);
    if (next) await handle.dispatch({ type: "go-to-step", step: next });
    setAdvice([]);
    setRefusal(undefined);
    setShow(false);
    await snapshotThisStep();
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
      if (out.advice.length) return;
    }
    await finishStep(real, labs);
  };

  const building = state.step === "build";
  const measuring = state.step === "measure";
  const image = screenImage(world, bench);
  const u = bench.lens - bench.object;
  const coaxial = Math.abs(bench.offAxis) <= E.coaxialTolerance;
  const atFirstU = Math.abs(u - FIRST_U) < 0.0005;

  const readings = state.readings
    .map(asLensReading)
    .filter((r): r is LensReading => r !== undefined);
  // The scale-reading drill comes before the first reading, unless done or skipped already, or
  // in an exam.
  const showDrill =
    state.mode !== "exam" &&
    readings.length === 0 &&
    drillDone === false &&
    !handle.events.some((e) => e.kind === "converging-lens.drill");
  const procedure = runRules(LENS_PROCEDURE_RULES, { readings, noImageAt: bench.noImageAt });
  const coaxialFinding = runRules(
    LENS_PROCEDURE_RULES.filter((r) => r.id === "lens-not-coaxial"),
    {
      readings: [
        {
          id: "bench",
          u: 0,
          v: 0,
          blur: 0,
          sharpestAt: 0,
          s: 0,
          readFrom: "centre",
          viewAngleDeg: 0,
          offAxis: bench.offAxis,
        },
      ],
      noImageAt: [],
    },
  );

  // Help levels, as in the other labs (master plan, "Assist levels").
  const levelFor = (skill: Skill): HelpLevel =>
    coachOn ? helpLevelFor(state, skill) : "on-my-own";
  const tableAssist = levelFor("tabulation") === "auto";
  const tableMarks = levelFor("tabulation") !== "on-my-own";
  const graphAssist = levelFor("graph") === "auto";
  const graphMarks = levelFor("graph") !== "on-my-own";
  const analysisAssist = levelFor("analysis") === "auto";
  const analysisMarks = levelFor("analysis") !== "on-my-own";
  const apparatusAuto = levelFor("apparatus") === "auto";
  const measureAuto = levelFor("measurement") === "auto";
  const readingText = (r: LensReading) =>
    t(`${P}.measure.reading`, { u: r.u.toFixed(1), v: r.v.toFixed(1) });

  // The table (step 6): u and v as read, 1/u and 1/v worked out.
  const table = results.table;
  const shownTable = tableAssist ? fillDerived(table) : table;
  const tableFindings = table.layout
    ? [
        ...runRules(rules?.TABLE_RULES ?? [], {
          table: parseTable(toTableView(shownTable)),
          plot: LENS_PLOT,
          // The range the student chooses is u's, which the question sets; v follows from it.
          spread: "u",
        }),
        ...(rules?.formulaUnitFindings(table) ?? []),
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
    const cells = lensReadingsIntoTable(current, readings, newRowId);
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

  // The graph (step 7): 1/v against 1/u by default, or any two columns the student picks.
  const numericColumns = table.columns.filter((c) => c.role !== "notes");
  const graphColumns = graphColumnsFor(plot.graph, table.columns, LENS_PLOT);
  const columnFor = (id: string) => table.columns.find((c) => c.id === id);
  const symbols = {
    x: columnFor(graphColumns.x)?.symbol ?? graphColumns.x,
    y: columnFor(graphColumns.y)?.symbol ?? graphColumns.y,
  };
  const graphData = pointsFor(shownTable, graphColumns.x, graphColumns.y);
  const graphShown = graphView(plot.graph, graphData, graphColumns, graphAssist, "both-axes");
  const rightGraph = plotsInverseVAgainstInverseU(graphColumns);
  // Where the line meets each axis: the student's line, or the best fit before they draw one.
  const reachLine = graphShown.line ?? referenceLine(graphData)?.line;
  const across = reachLine && rightGraph ? lineAcrossAxes(reachLine) : undefined;
  const graphFindings =
    graphData.length >= 2
      ? runRules(rules?.GRAPH_RULES ?? [], {
          sheet: graphShown.sheet,
          symbols,
          data: graphData,
          plotted: graphShown.plotted,
          line: graphShown.line,
          triangle: graphShown.triangle,
          // Both axes start from zero, and the line runs on to meet each of them at 1/f.
          reach: {
            x: [0, ...(across ? [across.to.x] : [])],
            y: [0, ...(across ? [across.from.y] : [])],
          },
        })
      : [];
  const lensGraphFindings = runRules(LENS_GRAPH_RULES, { columns: graphColumns, symbols });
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

  // The analysis (step 8): m1 and m2 where the line meets the axes, and f = 2 / (m1 + m2).
  const graphUnits = {
    x: columnFor(graphColumns.x)?.unit ?? "",
    y: columnFor(graphColumns.y)?.unit ?? "",
  };
  // f is a length in the unit the axes are the reciprocal of: cm⁻¹ gives cm.
  const fUnit = graphUnits.x.replace("⁻¹", "") || "cm";

  // The uncertainty layer (docs/content/uncertainty-brief.md): each cell's uncertainty, error bars
  // on the graph, and the result from the least-squares line with its uncertainty.
  const uncertainties = uncertain ? tableUncertainties(fillDerived(table)) : undefined;
  const bars = uncertainties
    ? new Map(
        [...uncertainties].map(([row, u]) => [
          row,
          { dx: u[graphColumns.x] ?? 0, dy: u[graphColumns.y] ?? 0 },
        ]),
      )
    : undefined;
  const fit =
    uncertain && rightGraph && graphData.length >= 3 && new Set(graphData.map((p) => p.x)).size >= 2
      ? fitLine(graphData)
      : undefined;
  // f = 2 ⁄ (m₁ + m₂): its uncertainty from the sum's, the two intercepts' errors and their
  // covariance (interceptSum), carried through the reciprocal.
  const lineUncertainty = (() => {
    if (!fit || !(fit.slope < 0)) return undefined;
    const sum = interceptSum(fit);
    if (!(sum.value > 0)) return undefined;
    const f = 2 / sum.value;
    const worked = (2 * sum.error) / sum.value ** 2;
    return { slope: fit.slopeError, f: { worked, percent: (100 * worked) / f } };
  })();
  const expected = lensExpected(graphShown.line, graphColumns, graphUnits, answers);
  const analysisFindings = runRules(LENS_ANALYSIS_RULES, { answers, expected });
  const analysisFlags = (id: string) =>
    analysisMarks ? analysisFindings.filter((f) => f.column === id) : [];
  const write = (id: string) => (a: { value: string; unit: string }) => {
    const e = writeAnswer(answers, id, a);
    if (e) void handle.record([e]);
  };
  const shownAnswer = (id: "m1" | "m2" | "f", unit: string, fallback: string) => {
    const typed = answers[id];
    const want = expected[id];
    if (typed?.value) return `${typed.value} ${typed.unit}`.trim();
    return want ? formatQuantity(want, 3, unit) : fallback;
  };

  const finishPanelStep = async () => {
    if (state.step === "tabulate") {
      // At Auto the worked-out cells were filled in for the student; finishing writes them in.
      if (tableAssist) await keepWorkedCells();
      await finishChecked(tableFindings, `table:${JSON.stringify(shownTable)}`);
    } else if (state.step === "plot") {
      await finishChecked(
        [...lensGraphFindings, ...graphFindings],
        `graph:${JSON.stringify(plot.graph)}`,
        aboutLabsDrawing(graphFindings, graphShown.drawn),
      );
    } else {
      await finishChecked(analysisFindings, `analysis:${JSON.stringify(answers)}`);
    }
  };
  const panel = state.step === "tabulate" || state.step === "plot" || state.step === "analyse";

  // The shelf comes first at Build: the parts the student picked are the ones on the bench.
  const shelf = lensShelfState(METHOD, handle.events);
  const shelfDone = shelf.done || stepIndex > STEPS.indexOf("build");
  const shelfLit = apparatusAuto ? APPARATUS.find((p) => !shelf.picked.has(p)) : undefined;
  const onBench = building && !shelfDone ? APPARATUS.filter((p) => shelf.picked.has(p)) : APPARATUS;

  // Guided measuring: the coach names the next reading, and lights the control for the next move.
  const guide = lensGuide(
    bench,
    readings.map((r) => r.u),
  );
  // At Build: the lens 20.0 cm from the ray box, then the gauze on the axis.
  const buildNext = !atFirstU ? "lens" : !coaxial ? "gauze" : "done";
  const firstLensTo = onScale(bench.object + FIRST_U);
  const cueHolder =
    building && shelfDone
      ? buildNext === "lens"
        ? ("lens" as const)
        : undefined
      : measuring
        ? guide.next === "lens"
          ? ("lens" as const)
          : guide.next === "focus"
            ? ("screen" as const)
            : undefined
        : undefined;
  const lit = (on: boolean) =>
    on && (apparatusAuto || measureAuto || show)
      ? { "data-cue": "", className: "ring-2 ring-primary" }
      : {};
  const target =
    show && measuring
      ? guide.next === "lens" && guide.lensTo !== undefined
        ? { holder: "lens" as const, at: guide.lensTo }
        : guide.screenTo !== undefined
          ? { holder: "screen" as const, at: guide.screenTo }
          : undefined
      : show && building && buildNext === "lens"
        ? { holder: "lens" as const, at: firstLensTo }
        : undefined;

  const takeReading = async () => {
    if (image.kind !== "image") {
      if (coachOn) await consult([live("lens-inside-focal-length", { u: cm(u) })]);
      else setRefusal(t(`${P}.measure.cannot`));
      return;
    }
    // With the coach on, a wrong reading is marked at once with its reason, and not written down.
    if (coachOn && !image.sharp) {
      await consult([live("lens-blurred-image", { cm: cm(Math.abs(image.s - image.sharpestAt)) })]);
      return;
    }
    const viewAngleDeg = eyeSide ? SIDE_ANGLE : 0;
    if (coachOn && eyeSide) {
      const shift = parallaxShift(METRE_RULE.pointerHeight ?? 0, SIDE_ANGLE) * 10;
      await consult([live("lens-scale-at-angle", { mm: shift.toFixed(1) })]);
      return;
    }
    const rng = createRng((handle.attempt.seed ^ (readings.length + 1)) >>> 0);
    const read = (x: number) =>
      recordedPosition(readPosition(x, { rng, ...(viewAngleDeg ? { viewAngleDeg } : {}) }));
    const o = read(bench.object);
    const data = lensReadingData(bench, {
      u: Number((read(bench.lens) - o).toFixed(1)),
      v: Number((read(bench.screen) - read(bench.lens)).toFixed(1)),
      viewAngleDeg,
    });
    if (!data) {
      setRefusal(t(`${P}.measure.cannot`));
      return;
    }
    setRefusal(undefined);
    setAdvice([]);
    setShow(false);
    await handle.dispatch({
      type: "record-reading",
      id: `reading-${globalThis.crypto.randomUUID().slice(0, 8)}`,
      data,
    });
  };

  /** "Fix it for me": the coach does the next move the student is stuck on. */
  const fix = async (rule: string) => {
    setShow(false);
    setAdvice([]);
    if (rule === "lens-scale-at-angle") {
      setEyeSide(false);
      setStatus(t(`${P}.coach.fixed.eye`));
      return;
    }
    if (rule === "lens-not-coaxial") {
      await act({ type: "set-height", to: 0 });
      setStatus(t(`${P}.coach.fixed.gauze`));
      return;
    }
    if (guide.lensTo === undefined) return;
    await actAll(lensMoves(bench, guide.lensTo, guide.screenTo));
    setStatus(
      rule === "lens-inside-focal-length"
        ? t(`${P}.coach.fixed.lens`, { to: cm(guide.lensTo) })
        : t(`${P}.coach.fixed.focus`, { to: cm(guide.screenTo ?? bench.screen) }),
    );
  };

  // A finding about a row says which one, by its number in the table as the student sees it.
  const rowOf = (f: { rows?: readonly string[] }) => {
    const i = results.table.rows.findIndex((r) => r.id === f.rows?.[0]);
    return i >= 0 ? i + 1 : "";
  };
  const findingCard = (
    f: { key: string; params?: Record<string, string | number>; rows?: readonly string[] },
    demonstrate = true,
  ) => (
    <div
      key={f.key}
      role="status"
      className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
    >
      <span className="flex items-center gap-2 font-semibold text-warn">
        <TriangleAlertIcon className="size-4" aria-hidden />
        {msg(`${f.key}.title`, { ...f.params, row: rowOf(f) })}
      </span>
      <span className="text-soft">{msg(`${f.key}.detail`, { ...f.params, row: rowOf(f) })}</span>
      {demonstrate && hasMessage(`${f.key}.demonstrate`) && (
        <span className="text-muted-foreground">{msg(`${f.key}.demonstrate`)}</span>
      )}
    </div>
  );
  // The coach on the bench speaks under the apparatus, beside what went wrong.
  const liveRules = Object.keys(LIVE_KEY);
  const benchAdvice = advice.filter((a) => liveRules.includes(a.finding.rule));
  const adviceCards = advice
    .filter((a) => !liveRules.includes(a.finding.rule))
    .map((a) => findingCard(a.finding, a.level === "demonstrate"));

  const imageState = image.kind !== "image" ? "none" : image.sharp ? "sharp" : "blurred";
  const description = t(`${P}.bench`, {
    object: cm(bench.object),
    lens: cm(bench.lens),
    screen: cm(bench.screen),
    image: t(`${P}.bench.${imageState}` as MessageKey),
  });
  const figure = {
    parts: onBench,
    at: { raybox: bench.object, lens: bench.lens, screen: bench.screen },
    gauze: bench.offAxis,
    image:
      image.kind === "image"
        ? {
            half: E.objectHalfHeight * image.magnification,
            blur: image.blur,
            offset: image.offset,
          }
        : undefined,
    ...(cueHolder && (apparatusAuto || measureAuto) ? { marks: [cueHolder] } : {}),
    target,
    ...(labels ? { letters: LETTERS } : {}),
    label: description,
  };
  const closeUpCaption = t(`${P}.measure.closeUp.${imageState}` as MessageKey);

  // The header's reset: the lens and the screen back where the bench started.
  const playback = {
    tools,
    onReset: () =>
      void (async () => {
        setAdvice([]);
        setShow(false);
        await actAll([
          { type: "move", part: "screen", to: LENS_BENCH_START.screen },
          { type: "move", part: "lens", to: LENS_BENCH_START.lens },
        ]);
      })(),
  };

  const lensControl = (
    <div {...lit(cueHolder === "lens")} data-control="lens">
      <PreciseControl
        label={t(`${L}.control.lens`)}
        value={Number(cm(bench.lens))}
        unit="cm"
        min={1}
        max={99}
        leastCount={METRE_RULE.resolution}
        fine={METRE_RULE.resolution}
        coarse={1}
        cue={
          apparatusAuto && building && buildNext === "lens"
            ? toward(Number(cm(bench.lens)), Number(cm(firstLensTo)), 0.1, 1)
            : undefined
        }
        onChange={(v) => void act({ type: "move", part: "lens", to: v / 100 })}
      />
    </div>
  );

  const main = panel ? (
    <section
      data-tour={state.step === "tabulate" ? "table" : state.step === "plot" ? "graph" : "analyse"}
      className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      {state.step === "tabulate" && (
        <TableBuilder
          table={table}
          shown={shownTable}
          assist={tableAssist}
          marks={tableMarks}
          flags={tableFlags}
          spec={{
            standard: LENS_STANDARD_TABLE,
            templates: LENS_TEMPLATES,
            defaultTemplate: "single",
            instruments: LENS_INSTRUMENTS,
            defaultKind: "length",
            rowsNeeded: Math.max(LENS_ROWS, new Set(readings.map((r) => r.u)).size),
            readingsSummary: readings.length ? readings.map(readingText).join(" · ") : undefined,
          }}
          onRun={results.run}
          onFillReadings={tableAssist ? fillReadings : undefined}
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
          showChecks={graphMarks && !graphAssist}
          onRun={plot.run}
          latest={plot.now}
          bars={bars}
          below={
            advice.length > 0 || (graphMarks && lensGraphFindings.length > 0) ? (
              <div className="flex flex-col gap-3">
                {advice.length > 0 ? adviceCards : lensGraphFindings.map((f) => findingCard(f))}
              </div>
            ) : null
          }
        />
      )}
      {state.step === "analyse" && (
        <section aria-label={t("lab.analyse.label")} className="flex w-full min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 border border-border bg-surface p-4">
            <h2 className="text-sm text-muted-foreground">{t("lab.analyse.label")}</h2>
            {!rightGraph || !graphShown.line ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-soft">
                  {rightGraph ? t(`${P}.analyse.needLine`) : t(`${P}.analyse.otherGraph`, symbols)}
                </p>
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
                  id="m1"
                  unit={graphUnits.y}
                  lead={t(`${P}.analyse.m1Lead`)}
                  written={answers.m1}
                  expected={expected.m1}
                  assist={analysisAssist}
                  marks={analysisMarks && !analysisAssist}
                  flagged={analysisFlags("m1")}
                  onWrite={write("m1")}
                />
                <AnswerLine
                  id="m2"
                  unit={graphUnits.x}
                  lead={t(`${P}.analyse.m2Lead`)}
                  written={answers.m2}
                  expected={expected.m2}
                  assist={analysisAssist}
                  marks={analysisMarks && !analysisAssist}
                  flagged={analysisFlags("m2")}
                  onWrite={write("m2")}
                />
                <AnswerLine
                  id="f"
                  unit={fUnit}
                  lead={t(`${P}.analyse.fLead`, {
                    m1: shownAnswer("m1", graphUnits.y, "m₁"),
                    m2: shownAnswer("m2", graphUnits.x, "m₂"),
                  })}
                  written={answers.f}
                  expected={expected.f}
                  assist={analysisAssist}
                  marks={analysisMarks && !analysisAssist}
                  flagged={analysisFlags("f")}
                  onWrite={write("f")}
                />
                {lineUncertainty && (
                  <div className="flex flex-col gap-2">
                    <span className="font-mono text-sm text-soft">
                      {t("lab.analyse.uncertainty.slope", {
                        u: showUncertainty(lineUncertainty.slope),
                      })}
                    </span>
                    <QuoteLine
                      symbol="f"
                      unit={fUnit}
                      worked={lineUncertainty.f.worked}
                      percent={lineUncertainty.f.percent}
                    />
                  </div>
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
  ) : state.step === "question" ? (
    <section
      data-tour="meet"
      className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 max-md:min-h-[1100px] md:p-6"
    >
      <Meet
        method={METHOD}
        params={{
          f: Number(cm(E.lens.focalLength)),
          aperture: Number(cm(E.lens.aperture)),
          least: METRE_RULE.resolution,
          length: Number(cm(E.benchLength)),
          screen: Number(cm(2 * E.screenHalfHeight)),
          gauze: Number(cm(2 * E.objectHalfHeight)),
        }}
        onDone={() => void finishStep()}
      />
    </section>
  ) : measuring && showDrill ? (
    <section
      data-tour="drill"
      className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      <Drill
        places={[
          ...E.objectDistances.map((d) => onScale(bench.object + d)),
          sharpScreenAt({ ...bench, lens: onScale(bench.object + FIRST_U) }) ?? bench.screen,
        ].map((m) => Number((m * 100).toFixed(1)))}
        onDone={() => {
          markDrillDone();
          void handle.record([{ kind: "converging-lens.drill", data: { done: true } }]);
        }}
      />
    </section>
  ) : building && !shelfDone ? (
    <section
      data-tour="shelf"
      className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      <Shelf
        method={METHOD}
        picked={shelf.picked}
        wrong={shelf.wrong}
        lit={shelfLit}
        onPick={(item) => void handle.record([{ kind: SHELF_EVENT[METHOD], data: { pick: item } }])}
      />
    </section>
  ) : (
    <section
      aria-label={t(`${L}.figure`)}
      className="relative flex min-w-0 flex-1 flex-col items-center justify-center-safe gap-4 bg-background p-4 md:overflow-y-auto md:p-6 md:pt-16"
    >
      <div className="absolute top-5 left-6 hidden flex-col gap-0.5 md:flex">
        <span className="text-sm text-muted-foreground">{t(`${L}.figure`)}</span>
        <span className="font-semibold">
          {measuring ? t(`${P}.measure.title`) : building ? t(`${P}.build.title`) : t(`${P}.title`)}
        </span>
      </div>
      {/* The screen close up stands beside the bench on a wide screen and under it on a narrow
          one, so the image is always in view while the screen moves. */}
      <div className="flex w-full flex-col items-center gap-4 2xl:flex-row 2xl:items-start 2xl:justify-center">
        <BenchStage
          camera={{ experimentId: E.id, step: state.step, frame: LENS_FRAMES[state.step] }}
          figure={figure}
          movable={building || measuring ? ["lens", "screen"] : []}
          cue={cueHolder}
          onMove={(h, m) => act({ type: "move", part: h === "screen" ? "screen" : "lens", to: m })}
          reserve={measuring ? 470 : 300}
        />
        {(building || measuring) && (
          <CloseUp
            figure={figure}
            holders={["screen"]}
            caption={closeUpCaption}
            className="w-full max-w-[280px] 2xl:w-64"
          />
        )}
      </div>
      {benchAdvice.length > 0 && (
        <div data-bench-coach ref={reveal} className="flex w-full max-w-xl flex-col gap-3">
          {benchAdvice.map((a) => (
            <div
              key={a.finding.rule}
              role="status"
              className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
            >
              <span className="flex items-center gap-2 font-semibold text-warn">
                <TriangleAlertIcon className="size-4" aria-hidden />
                {msg(`${a.finding.key}.title`, a.finding.params)}
              </span>
              <span className="text-foreground">
                {msg(`${a.finding.key}.detail`, a.finding.params)}
              </span>
              {(a.level === "demonstrate" || show) &&
                hasMessage(`${a.finding.key}.demonstrate`) && (
                  <span className="text-soft">
                    {msg(`${a.finding.key}.demonstrate`, a.finding.params)}
                  </span>
                )}
              {show && target && (
                <span className="text-soft">{t(`${L}.coach.target`, { to: cm(target.at) })}</span>
              )}
              {offersFix(tries, a.finding.rule, true) && (
                <span className="text-sm text-danger">{t("lab.coach.secondTry")}</span>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setShow(true)}>
                  {t("lab.coach.showMe")}
                </Button>
                {offersFix(tries, a.finding.rule, true) && (
                  <Button onClick={() => void fix(a.finding.rule)}>
                    {t("lab.coach.fixForMe")}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {labels && (
        <figure
          aria-label={t(`${L}.labels.key`)}
          className="order-last w-full max-w-[920px] border border-border bg-surface px-3.5 py-3 text-sm"
        >
          <figcaption className="font-semibold">{t(`${L}.labels.key`)}</figcaption>
          <dl className="mt-1.5 grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-4 gap-y-1">
            {onBench.map((p) => (
              <div key={p} className="flex gap-2">
                <dt className="font-mono">{LETTERS[p]}</dt>
                <dd>{partName(p)}</dd>
              </div>
            ))}
          </dl>
        </figure>
      )}
      <div role="status" aria-live="polite" className="sr-only">
        {status ?? ""}
      </div>
      {refusal && (
        <p
          role="alert"
          className="w-full max-w-[760px] border border-warn bg-warn-wash p-3 text-sm"
        >
          {refusal}
        </p>
      )}
    </section>
  );

  return (
    <LabFrame
      benchLabels={loadBenchLabels}
      lesson={LENS_LESSON}
      live={liveReadings(LENS_LIVE, state.readings)}
      // u as the holders stand on the rule now, cm: amber in the first tile until it is measured.
      liveSetting={u * 100}
      snapshot={snaps.snapshot}
      snapshotsTaken={snaps.taken}
      experimentId={E.id}
      handle={handle}
      audio={audio}
      uncertain={uncertain}
      setUncertain={setUncertain}
      advice={advice}
      rowOf={rowOf}
      spokenStep={spokenStepFor(P)}
      playback={playback}
      main={main}
      instructions={
        <>
          {state.step === "question" && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.question.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.question.text`)}</p>
            </>
          )}
          {state.step === "predict" && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.predict.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.predict.text`)}</p>
              <div
                data-tour="predict"
                className="flex flex-col gap-2"
                role="group"
                aria-label={t(`${P}.predict.title`)}
              >
                {(["rise", "fall", "same"] as const).map((c) => (
                  <Button
                    key={c}
                    variant={prediction === c ? "default" : "outline"}
                    aria-pressed={prediction === c}
                    onClick={() =>
                      void handle.record([{ kind: "converging-lens.predict", data: { choice: c } }])
                    }
                  >
                    {t(`${P}.predict.${c}`)}
                  </Button>
                ))}
              </div>
              {prediction && (
                <p className="text-muted-foreground">
                  {t(`${P}.predict.saved`, { choice: t(`${P}.predict.${prediction}`) })}
                </p>
              )}
            </>
          )}
          {building && !shelfDone && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${L}.shelf.bench`)}
              </h2>
              <span className="font-mono text-sm text-muted-foreground">
                {t(`${L}.shelf.count`, { n: shelf.picked.size, total: APPARATUS.length })}
              </span>
              <div className="h-1 bg-border" aria-hidden>
                <div
                  className="h-full bg-primary"
                  style={{ width: `${(100 * shelf.picked.size) / APPARATUS.length}%` }}
                />
              </div>
              <ul className="flex flex-col gap-1 text-sm">
                {APPARATUS.filter((p) => shelf.picked.has(p)).map((p) => (
                  <li key={p}>{partName(p)}</li>
                ))}
              </ul>
              <Button
                disabled={!shelf.all}
                onClick={() =>
                  void handle.record([{ kind: SHELF_EVENT[METHOD], data: { done: true } }])
                }
              >
                {t(`${L}.shelf.start`)}
              </Button>
            </>
          )}
          {building && shelfDone && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.build.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.build.why`)}</p>
              {coachOn && (
                <p
                  data-next-step
                  className="border border-primary bg-accent-wash px-3.5 py-2.5 text-sm"
                >
                  {buildNext === "lens"
                    ? t(`${P}.build.next.lens`, { to: cm(firstLensTo) })
                    : buildNext === "gauze" && image.kind === "image"
                      ? t(`${P}.build.next.gauze`, {
                          mm: Math.round(Math.abs(image.offset) * 1000),
                          way: t(image.offset > 0 ? `${P}.build.above` : `${P}.build.below`),
                          action: t(bench.offAxis > 0 ? `${P}.build.lower` : `${P}.build.raise`),
                        })
                      : t(`${P}.build.next.done`)}
                </p>
              )}
              <div className="flex flex-col gap-1.5">
                <CheckItem n={1} state={atFirstU ? "done" : "current"}>
                  {t(`${P}.build.u`)}
                </CheckItem>
                <CheckItem n={2} state={coaxial ? "done" : atFirstU ? "current" : "todo"}>
                  {t(`${P}.build.coaxial`)}
                </CheckItem>
              </div>
              <div data-tour="lens-control">{lensControl}</div>
              <div data-tour="gauze" {...lit(buildNext === "gauze")} data-control="gauze">
                <PreciseControl
                  label={t(`${P}.build.gauzeControl`)}
                  value={Math.round(bench.offAxis / MM)}
                  unit="mm"
                  min={-GAUZE_REACH / MM}
                  max={GAUZE_REACH / MM}
                  leastCount={1}
                  fine={1}
                  coarse={5}
                  cue={
                    apparatusAuto && buildNext === "gauze"
                      ? toward(Math.round(bench.offAxis / MM), 0, 1, 5)
                      : undefined
                  }
                  onChange={(v) =>
                    void act({ type: "set-height", to: Number((v * MM).toFixed(4)) })
                  }
                />
              </div>
              {adviceCards}
              <Button
                onClick={() =>
                  void finishChecked(
                    coaxialFinding,
                    `build:${bench.offAxis}:${bench.lens - bench.object}`,
                  )
                }
              >
                {t("lab.steps.finishBuilding")}
              </Button>
            </>
          )}
          {state.step === "check" && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.check.title`)}
              </h2>
              <div data-tour="checks" className="flex flex-col gap-2">
                {coaxialFinding.map((f) => findingCard(f))}
                {!atFirstU && <p className="text-soft">{t(`${P}.check.u`, { u: cm(u) })}</p>}
                {coaxialFinding.length === 0 && atFirstU && (
                  <p className="text-soft">{t(`${P}.check.right`)}</p>
                )}
              </div>
              {(coaxialFinding.length > 0 || !atFirstU) && (
                <Button
                  variant="outline"
                  onClick={() => void handle.dispatch({ type: "go-to-step", step: "build" })}
                >
                  {t(`${P}.check.fix`)}
                </Button>
              )}
            </>
          )}
          {measuring && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.measure.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.measure.why`)}</p>
              {coachOn && (
                <p
                  data-next-reading
                  className="border border-primary bg-accent-wash px-3.5 py-2.5 text-sm"
                >
                  {guide.next === "done"
                    ? t(`${P}.measure.next.done`)
                    : guide.next === "lens"
                      ? t(`${P}.measure.next.lens`, {
                          u: cm(guide.u!),
                          object: cm(bench.object),
                          to: cm(guide.lensTo!),
                        })
                      : guide.next === "focus"
                        ? t(`${P}.measure.next.focus`, { to: cm(guide.screenTo ?? bench.screen) })
                        : t(`${P}.measure.next.take`)}
                </p>
              )}
              <div data-tour="controls" className="flex flex-col gap-3">
                {lensControl}
                {coachOn && measureAuto && guide.next === "lens" && guide.lensTo !== undefined && (
                  <Button
                    variant="outline"
                    aria-current="step"
                    {...lit(true)}
                    onClick={() => void actAll(lensMoves(bench, guide.lensTo!))}
                  >
                    {t(`${P}.measure.goLens`, { to: cm(guide.lensTo) })}
                  </Button>
                )}
                <div {...lit(cueHolder === "screen")} data-control="screen">
                  <PreciseControl
                    label={t(`${L}.control.screen`)}
                    value={Number(cm(bench.screen))}
                    unit="cm"
                    min={1}
                    max={99}
                    leastCount={METRE_RULE.resolution}
                    fine={METRE_RULE.resolution}
                    coarse={1}
                    cue={
                      measureAuto && guide.next === "focus" && guide.screenTo !== undefined
                        ? toward(Number(cm(bench.screen)), Number(cm(guide.screenTo)), 0.1, 1)
                        : undefined
                    }
                    onChange={(v) => void act({ type: "move", part: "screen", to: v / 100 })}
                  />
                </div>
              </div>
              <div
                data-tour="eye"
                role="group"
                aria-label={t(`${L}.eye.title`)}
                className="flex flex-col gap-1.5"
              >
                <span className="text-xs text-muted-foreground">{t(`${L}.eye.title`)}</span>
                <div className="flex self-start border border-border">
                  {([false, true] as const).map((side) => (
                    <button
                      key={String(side)}
                      type="button"
                      aria-pressed={eyeSide === side}
                      onClick={() => setEyeSide(side)}
                      className={
                        eyeSide === side
                          ? "bg-foreground px-3 py-1.5 text-sm text-background focus-visible:outline-2 focus-visible:outline-ring"
                          : "px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                      }
                    >
                      {t(side ? `${L}.eye.angle` : `${L}.eye.square`)}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                data-tour="take"
                className="self-start"
                {...lit(guide.next === "take")}
                aria-current={measureAuto && guide.next === "take" ? "step" : undefined}
                onClick={() => void takeReading()}
              >
                {t(`${P}.measure.take`)}
              </Button>
              {!coachOn && procedure.map((f) => findingCard(f))}
              {adviceCards}
              {readings.length ? (
                <table className="w-full border-collapse font-mono text-sm" data-readings-table>
                  <caption className="pb-1.5 text-left font-sans text-xs text-muted-foreground">
                    {t(`${P}.measure.table.caption`)}
                  </caption>
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      {(["u", "v"] as const).map((c) => (
                        <th
                          key={c}
                          scope="col"
                          className="border border-border px-2 py-1 font-normal"
                        >
                          {t(`${P}.measure.table.${c}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {readings.map((r) => (
                      <tr key={r.id}>
                        <td className="border border-border px-2 py-1">{r.u.toFixed(1)}</td>
                        <td className="border border-border px-2 py-1">{r.v.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <span className="text-sm text-soft">{t(`${P}.measure.none`)}</span>
              )}
              <Button
                disabled={!readings.length}
                {...lit(guide.next === "done")}
                onClick={() =>
                  void finishChecked(
                    procedure,
                    `measure:${readings.length}:${bench.noImageAt.length}`,
                  )
                }
              >
                {t("lab.steps.finishMeasuring")}
              </Button>
            </>
          )}
          {panel && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.${state.step}.title` as MessageKey)}
              </h2>
              <p className="text-soft">{t(`${P}.${state.step}.why` as MessageKey)}</p>
              {state.step === "tabulate" && !hasEntries(table) && (
                <span className="text-sm text-soft">{t("lab.table.needed")}</span>
              )}
              {/* Off until the table has a reading in it, as Finish measuring is until one is taken: the
                  table loads a moment after the step, and finishing without it left no graph. */}
              <Button
                disabled={state.step === "tabulate" && !hasEntries(table)}
                onClick={() => void finishPanelStep()}
              >
                {state.step === "tabulate"
                  ? t("lab.steps.finishTabulating")
                  : state.step === "plot"
                    ? t("lab.steps.finishPlotting")
                    : t("lab.steps.finishAnalysing")}
              </Button>
            </>
          )}
          {(state.step === "conclude" || state.step === "report") && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {stepName(state.step)}
              </h2>
              <p className="text-soft">
                {state.step === "conclude"
                  ? t(`${P}.conclude.text`, { f: shownAnswer("f", fUnit, "f") })
                  : t("report.openHint")}
              </p>
              {state.step === "report" && (
                <Link
                  data-tour="report"
                  href={`/lab/${E.id}/report`}
                  className="flex h-9 items-center self-start bg-primary px-3 text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {t("report.open")}
                </Link>
              )}
              {state.step === "conclude" && next && (
                <Button className="self-start" onClick={() => void finishStep()}>
                  {t("lab.steps.continue", { step: stepName(next) })}
                </Button>
              )}
            </>
          )}
          {(state.step === "question" || state.step === "predict" || state.step === "check") &&
            next && (
              <Button
                disabled={
                  (state.step === "predict" && !prediction) ||
                  (state.step === "check" && (coaxialFinding.length > 0 || !atFirstU))
                }
                onClick={() => void finishStep()}
              >
                {t("lab.steps.continue", { step: stepName(next) })}
              </Button>
            )}
        </>
      }
      explanation={
        <>
          <h2 className="font-display text-2xl leading-tight font-bold">
            {t(`${P}.explain.title`)}
          </h2>
          <p className="text-soft">{t(`${P}.explain.text`)}</p>
          <div className="flex flex-col gap-2.5 border border-border bg-background p-4">
            <span className="text-center font-mono text-[22px]">1/u + 1/v = 1/f</span>
            <div className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-2.5 gap-y-1 text-sm text-soft">
              {(["u", "v", "f"] as const).map((s) => (
                <span key={s} className="contents">
                  <span className="font-mono text-foreground">{s}</span>
                  <span>{t(`${P}.explain.${s}`)}</span>
                </span>
              ))}
            </div>
          </div>
          <p className="text-soft">{t(`${P}.explain.graph`)}</p>
          <Link
            href={`/lab/${E.id}/sheets`}
            className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("sheets.link")}
          </Link>
          <Link
            href={`/lab/${E.id}/check`}
            className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("labData.check.link")}
          </Link>
          {handle.attempt.mode !== "exam" && (
            <Link
              href={`/lab/${E.id}/exam`}
              className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t("exam.try")}
            </Link>
          )}
        </>
      }
      tips={
        <>
          <h2 className="font-display text-2xl leading-tight font-bold">{t(`${P}.tips.title`)}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-4.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n}>{t(`${P}.tips.${n}` as MessageKey)}</li>
            ))}
          </ul>
        </>
      }
    />
  );
}
