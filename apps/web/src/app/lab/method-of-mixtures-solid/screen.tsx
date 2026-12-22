"use client";

import { LogoLoader } from "@pa/ui";
import {
  fillDerived,
  tableUncertainties,
  formatQuantity,
  parseTable,
  pointsFor,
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
  asSolidReading,
  correctSolidBench,
  cWithUncertainty,
  decideSolid,
  hotSolid,
  metalOf,
  methodOfMixtures,
  MIXTURES_THERMOMETER,
  plotsThetaAgainstT,
  SOLID_ANALYSIS_RULES,
  SOLID_GRAPH_RULES,
  SOLID_INSTRUMENTS,
  SOLID_PLOT,
  SOLID_PROCEDURE_RULES,
  SOLID_STANDARD_TABLE,
  SOLID_TEMPLATES,
  type SolidBench,
  type SolidCommand,
  solidExpected,
  solidGuide,
  solidPeak,
  solidProjection,
  type SolidReading,
  solidReadingData,
  solidReadingsIntoTable,
  solidThermometer,
  solidWaterCarried,
  tabulatedRun,
  type Weighing,
} from "@pa/experiments";
import { liveReadings } from "@pa/experiments/live-tiles";
import { SOLID_LIVE } from "@pa/experiments/live-tiles-solid";
import { SOLID_LESSON } from "@pa/experiments/lesson-solid";
import { SOLID_FRAMES } from "@pa/experiments/step-frames-solid";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
// The mixtures copy, the hot solid's with it, is kept apart from the shared messages.
import "@pa/i18n/method-of-mixtures-solid";
import { parallaxShift, quantise } from "@pa/instruments";
import { Button } from "@pa/ui/components/button";
import { TriangleAlertIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { LabelsButton } from "../bench-tools";
import { graphColumnsFor, graphView, headingFor, useGraph } from "../graph-sheet";
import { countTries, offersFix } from "../coach-tries";
import {
  AnswerLine,
  Calculator,
  GraphPanel,
  lazyPanel,
  QuoteLine,
  TableBuilder,
} from "../lazy-panels";
import {
  lettersFor,
  MIXTURES_APPARATUS,
  mixturesShelfState,
  partName,
  SHELF_EVENT,
} from "../mixtures/shelf-state";
import { useUncertainties } from "../use-uncertainties";
import { LabFrame, spokenStepFor } from "../lab-frame";
import { aboutLabsDrawing, lessonStep } from "../lesson-progress";
import { nextStepOf } from "../lab-steps";
import { CheckItem } from "../parts";
import { flagsFor, hasEntries, useTable } from "../table-builder";
import { useEventClock } from "../use-event-clock";
import { useMarkingRules } from "../use-marking-rules";
import { useLabSnapshots } from "../use-lab-snapshots";
import { useAttempt } from "../use-attempt";
import { useAudio } from "../use-audio";
import { useDeviceFlag } from "../drills/use-device-flag";

/** Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): loaded after the bench. */
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-solid").then((m) => m.SOLID_LABELS);

const H = hotSolid;
const P = "experiments.method-of-mixtures-solid";
const PREDICT = "method-of-mixtures-solid.predict";
const LIFTED = "method-of-mixtures-solid.lifted";
const READ = "method-of-mixtures-solid.read";
const msg = (key: string, params?: Record<string, string | number>) =>
  hasMessage(key) ? t(key as MessageKey, params) : key;
const stepName = (s: Step) => t(`lab.steps.${s}` as MessageKey);
const deg = (c: number) => c.toFixed(1);
const grams = (g: number) => `${g.toFixed(1)} g`;
/** Where the eye is when reading the thermometer: above it looks down, below it looks up, degrees. */
const EYE = { above: 20, level: 0, below: -20 } as const;
// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(() => import("../mixtures/bench").then((m) => m.MixturesBenchStage));
const CloseUp = lazyPanel(
  () => import("../mixtures/bench").then((m) => m.ThermometerCloseUp),
  false,
);
const Meet = lazyPanel(() => import("../mixtures/meet").then((m) => m.MixturesMeet));
const Shelf = lazyPanel(() => import("../mixtures/shelf").then((m) => m.MixturesShelf));
// The thermometer-reading drill, before the first reading only.
const Drill = lazyPanel(() => import("../mixtures/drill").then((m) => m.MixturesThermometerDrill));
const METHOD = "solid";
const APPARATUS = MIXTURES_APPARATUS[METHOD];
const LETTERS = lettersFor(METHOD);
/** Brings an element that has just appeared into view. */
const reveal = (el: HTMLElement | null) =>
  el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
/** A live mistake, raised the moment it is made (the coach's rule id and its words). */
type LiveRule = "solid-water-carried" | "solid-splashed" | "solid-read-before-peak";
const LIVE_KEY: Record<LiveRule, string> = {
  "solid-water-carried": "experiments.method-of-mixtures-solid.coach.wet",
  "solid-splashed": "experiments.method-of-mixtures-solid.coach.dropped",
  "solid-read-before-peak": "experiments.method-of-mixtures-solid.coach.early",
};
const liveFinding = (rule: LiveRule): Finding => ({
  rule,
  severity: "warning",
  skill: "measurement",
  key: LIVE_KEY[rule],
  params: {},
});
type Eye = keyof typeof EYE;
const EYES = Object.keys(EYE) as Eye[];
/** A toggle pressed in is drawn light, as on the board. */
const pressed = (on: boolean) =>
  on
    ? "flex-1 border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background dark:border-foreground dark:bg-foreground dark:hover:bg-foreground/90"
    : "flex-1";

/**
 * The method of mixtures with a hot solid (the approved board "The method of mixtures: a hot solid,
 * read every minute"): the same lab as the others, with the balance, the beaker of boiling water and
 * the calorimeter, and a clock that runs on the events' own times, so the move across and the
 * minutes since the solid went in carry on across a reload; then the shared table builder and
 * graph sheet (θ against t, read for its highest point), and c from the book's equation, with the
 * metal named once c is found (decision 7). Exam mode runs the same lab with the coach off.
 */
export function MethodOfMixturesSolidScreen() {
  const handle = useAttempt(H.id);
  // Snapshots: the camera and C, and one for the notebook as each step is first finished.
  const snaps = useLabSnapshots(handle, SOLID_PLOT);
  // The table and graph marking rules, loaded from Predict on.
  const { rules, waiting } = useMarkingRules(handle?.state.step);
  const [uncertain, setUncertain] = useUncertainties();
  const audio = useAudio();
  const [refusal, setRefusal] = useState<string>();
  const [advice, setAdvice] = useState<Advice[]>([]);
  const [checked, setChecked] = useState<string>();
  // How the student moves the solid across, chosen before they put it in.
  const [shaken, setShaken] = useState(false);
  const [gently, setGently] = useState(false);
  const [eye, setEye] = useState<Eye>("level");
  const [now, setNow] = useState(() => Date.now());
  // Pause and speed: the solid cools in the air and the water warms on the bench clock, kept in the
  // attempt, so a pause or a faster bench carries on across a reload.
  const clock = useEventClock(handle);
  const benchNow = clock.toBench(now);

  const bench = useMemo(
    () => (handle ? replay(solidProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );
  const prediction = useMemo(() => {
    const e = handle?.events.findLast((x) => x.kind === PREDICT);
    const choice = (e?.data as { choice?: string } | null)?.choice;
    return choice === "solid" || choice === "water" || choice === "same" ? choice : undefined;
  }, [handle]);
  // Since the calorimeter was last emptied: when the solid was lifted out, when it went in, and
  // the readings taken since, from the events.
  const results = useTable(handle);
  const plot = useGraph(handle);
  const answers = useMemo(
    () => (handle ? replay(answersProjection, handle.attempt, handle.events) : {}),
    [handle],
  );
  const run = useMemo(() => {
    const events = clock.events;
    const since = events.findLastIndex((e) => e.kind === "calorimeter.empty");
    const after = events.slice(since + 1);
    const inAt = after.findLast((e) => e.kind === "solid.transfer")?.at;
    return {
      lifted: after.findLast((e) => e.kind === LIFTED)?.at,
      inAt,
      reads: after
        .filter((e) => e.kind === READ)
        .map((e) => e.data as { t: number; reading: number })
        .filter((d) => typeof d.t === "number" && typeof d.reading === "number"),
    };
  }, [clock.events]);

  const inside = bench?.transfer !== null && bench?.transfer !== undefined;
  const ticking = inside || run.lifted !== undefined;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [ticking]);

  const [labels, setLabels] = useState(true);
  // Done or skipped once on this device, the drill is not offered again (as in the pendulum).
  const [drillDone, markDrillDone] = useDeviceFlag("drill:lab:method-of-mixtures-solid");
  const [tries, setTries] = useState<Record<string, number>>({});
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<string>();
  const tools = useMemo(
    () => <LabelsButton on={labels} onToggle={() => setLabels((v) => !v)} />,
    [labels],
  );
  const consult = useCallback(
    async (findings: Finding[]) => {
      if (!handle) return;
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

  // The words for Build on (measuring, the coach's findings) load at Predict, not on the first
  // visit (the lab's JavaScript budget); from Build on the lab waits for them, so no key shows.
  const [later, setLater] = useState(() =>
    hasMessage("experiments.method-of-mixtures-solid.measure.moveTitle"),
  );
  const pastQuestion = !!handle && handle.state.step !== "question";
  useEffect(() => {
    if (pastQuestion && !later)
      void import("@pa/i18n/method-of-mixtures-solid-later").then(() => setLater(true));
  }, [pastQuestion, later]);
  if (!handle || !bench || waiting) {
    return <LogoLoader fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const stepIndex = STEPS.indexOf(state.step);
  const next = nextStepOf(handle.attempt.mode, state.step);

  const act = async (command: SolidCommand) => {
    const d = decideSolid(bench, command);
    if (!d.ok) {
      setRefusal(t(`${P}.refused.${d.reason}` as MessageKey));
      return false;
    }
    setRefusal(undefined);
    // The bench's own sounds: the balance settling; water and the solid going in; the lid and the
    // stirrer.
    audio.sound(
      command.type === "weigh"
        ? "tick"
        : command.type === "cover" || command.type === "stir"
          ? "slide"
          : "swish",
    );
    await handle.record(d.events);
    return true;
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
  const coachOn = coachIsOn(state);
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
  const w = bench.weighed;
  const allWeighed = w.solid !== undefined && w.empty !== undefined && w.filled !== undefined;
  const setUpRight = allWeighed && bench.covered;
  // The last mass weighed, as the balance shows it.
  const lastWeighed = handle.events.findLast((e) => e.kind === "balance.weigh")?.data as
    { what?: Weighing } | undefined;
  const balance = lastWeighed?.what ? w[lastWeighed.what] : undefined;

  const t0 = inside && run.inAt !== undefined ? Math.max(0, (benchNow - run.inAt) / 1000) : 0;
  const second = Math.floor(t0);
  const inAir =
    !inside && run.lifted !== undefined ? Math.max(0, (benchNow - run.lifted) / 1000) : 0;

  const readings = state.readings
    .map(asSolidReading)
    .filter((r): r is SolidReading => r !== undefined);
  const procedure = runRules(SOLID_PROCEDURE_RULES, { readings });

  // Help levels, as in the other labs (master plan, "Assist levels").
  const levelFor = (skill: Skill): HelpLevel =>
    coachIsOn(state) ? helpLevelFor(state, skill) : "on-my-own";
  const measureMarks = levelFor("measurement") !== "on-my-own";
  const tableAssist = levelFor("tabulation") === "auto";
  const tableMarks = levelFor("tabulation") !== "on-my-own";
  const graphAssist = levelFor("graph") === "auto";
  const graphMarks = levelFor("graph") !== "on-my-own";
  const analysisAssist = levelFor("analysis") === "auto";
  const analysisMarks = levelFor("analysis") !== "on-my-own";
  const apparatusAuto = levelFor("apparatus") === "auto";
  const measureAuto = levelFor("measurement") === "auto";
  // The shelf comes first at Build: the parts the student picked are the ones on the bench.
  const shelf = mixturesShelfState(METHOD, handle.events);
  const shelfDone = shelf.done || stepIndex > STEPS.indexOf("build");
  const shelfLit = apparatusAuto ? APPARATUS.find((p) => !shelf.picked.has(p)) : undefined;
  const onBench = building && !shelfDone ? APPARATUS.filter((p) => shelf.picked.has(p)) : APPARATUS;
  // Guided measuring: the coach names the next thing to do, and lights its button.
  const guide = solidGuide(bench, {
    lifted: run.lifted !== undefined,
    t: t0,
    reads: run.reads,
    taken: inside && readings.length > 0,
  });
  // The thermometer drill, before the first reading: nothing on the bench is lit meanwhile.
  const drilling =
    measuring &&
    state.mode !== "exam" &&
    readings.length === 0 &&
    drillDone === false &&
    !handle.events.some((e) => e.kind === "method-of-mixtures-solid.drill");
  const auto = ((building && apparatusAuto) || (measuring && measureAuto)) && !drilling;
  const cue = (m: typeof guide.next, on = true) =>
    auto && on && guide.next === m
      ? { "aria-current": "step" as const, className: "ring-2 ring-primary" }
      : {};

  // The table (step 6): the last run's readings, t and θ. The graph is a curve, so the table's
  // range and straight-line outlier checks do not apply; its headings and decimals do.
  const tabulated = tabulatedRun(readings);
  const table = results.table;
  const shownTable = tableAssist ? fillDerived(table) : table;
  const tableFindings = table.layout
    ? runRules(rules?.TABLE_RULES ?? [], { table: parseTable(toTableView(shownTable)) })
    : [];
  const tableFlags = flagsFor(
    tableMarks
      ? tableFindings.filter((f) => f.severity !== "good")
      : advice.map((a) => a.finding).filter((f) => f.skill === "tabulation"),
  );
  const fillReadings = () => {
    const current = results.now();
    const newRowId = () => `row-${globalThis.crypto.randomUUID().slice(0, 8)}`;
    const cells = solidReadingsIntoTable(current, tabulated, newRowId);
    const newRows = [...new Set(cells.map((c) => c.row))].filter(
      (id) => !current.rows.some((r) => r.id === id),
    );
    void results.run([
      ...newRows.map((id) => ({ type: "add-row" as const, id })),
      ...cells.map((c) => ({ type: "set-cell" as const, ...c })),
    ]);
  };

  // The graph (step 7): θ against t, a curve read for its highest point.
  const numericColumns = table.columns.filter((c) => c.role !== "notes");
  const graphColumns = graphColumnsFor(plot.graph, table.columns, SOLID_PLOT);
  const columnFor = (id: string) => table.columns.find((c) => c.id === id);
  const symbols = {
    x: columnFor(graphColumns.x)?.symbol ?? graphColumns.x,
    y: columnFor(graphColumns.y)?.symbol ?? graphColumns.y,
  };
  const graphData = pointsFor(shownTable, graphColumns.x, graphColumns.y);
  const graphShown = graphView(plot.graph, graphData, graphColumns, graphAssist, "points");
  const rightGraph = plotsThetaAgainstT(graphColumns);
  // The uncertainty layer (docs/content/uncertainty-brief.md): each cell's uncertainty and the
  // graph's error bars.
  const uncertainties = uncertain ? tableUncertainties(fillDerived(table)) : undefined;
  const bars = uncertainties
    ? new Map(
        [...uncertainties].map(([row, u]) => [
          row,
          { dx: u[graphColumns.x] ?? 0, dy: u[graphColumns.y] ?? 0 },
        ]),
      )
    : undefined;
  const graphFindings =
    graphData.length >= 2
      ? runRules(rules?.GRAPH_RULES ?? [], {
          sheet: graphShown.sheet,
          symbols,
          data: graphData,
          plotted: graphShown.plotted,
          line: graphShown.line,
          triangle: graphShown.triangle,
        })
      : [];
  const solidGraphFindings = runRules(SOLID_GRAPH_RULES, { columns: graphColumns, symbols });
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

  // The analysis (step 8): T, the highest on the graph, and c from the book's equation.
  const expected = solidExpected(graphShown.plotted, graphColumns, tabulated, answers);
  const analysisFindings = runRules(SOLID_ANALYSIS_RULES, { answers, expected });
  const analysisFlags = (id: string) =>
    analysisMarks ? analysisFindings.filter((f) => f.column === id) : [];
  const write = (id: string) => (a: { value: string; unit: string }) => {
    const e = writeAnswer(answers, id, a);
    if (e) void handle.record([e]);
  };
  const answerText = (id: "T" | "c", unit: string) => {
    const typed = answers[id];
    if (typed?.value) return `${typed.value} ${typed.unit}`.trim();
    const worked = expected[id];
    return worked ? formatQuantity(worked, 3, unit) : id;
  };
  const metal = metalOf(bench.world.metal.c);

  const finishPanelStep = async () => {
    if (state.step === "tabulate") {
      await finishChecked(tableFindings, `table:${JSON.stringify(shownTable)}`);
    } else if (state.step === "plot") {
      await finishChecked(
        [...solidGraphFindings, ...graphFindings],
        `graph:${JSON.stringify(plot.graph)}`,
        aboutLabsDrawing(graphFindings, graphShown.drawn),
      );
    } else {
      await finishChecked(analysisFindings, `analysis:${JSON.stringify(answers)}`);
    }
  };
  const panel = state.step === "tabulate" || state.step === "plot" || state.step === "analyse";

  // What the thermometer shows the student, read from where their eye is, to 0.1 °C.
  const shownAt = (b: SolidBench, at: number) =>
    quantise(
      solidThermometer(b, at) + parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE[eye]),
      MIXTURES_THERMOMETER.resolution,
    );
  const shown = shownAt(bench, t0);
  const start = shownAt({ ...bench, transfer: null }, 0);
  const highestRead = run.reads.reduce<{ t: number; reading: number } | undefined>(
    (a, r) => (a === undefined || r.reading > a.reading ? r : a),
    undefined,
  );
  const fallen =
    run.reads.length >= 2 &&
    highestRead !== undefined &&
    run.reads.at(-1)!.reading < highestRead.reading;

  // The live warning for boiling water carried in, as a reading of this run would judge it.
  const asRun = (b: SolidBench): SolidReading | undefined =>
    b.transfer && b.water !== null
      ? {
          id: "bench",
          solid: b.world.mass,
          empty: methodOfMixtures.calorimeter.mass * 1000,
          filled: methodOfMixtures.calorimeter.mass * 1000 + b.water,
          start: methodOfMixtures.room,
          highest: methodOfMixtures.room,
          t: 0,
          last: 0,
          series: [],
          c: b.world.metal.c,
          mass: b.world.mass,
          water: b.water,
          covered: b.covered,
          stirring: b.stirring,
          after: b.transfer.after,
          shaken: b.transfer.shaken,
          gently: b.transfer.gently,
          thermometerAngle: 0,
        }
      : undefined;
  const live = asRun(bench);
  const wet = live && !live.shaken ? solidWaterCarried.check({ readings: [live] })[0] : undefined;

  const takeReading = async () => {
    // With the coach on, recording before the reading has fallen is marked at once.
    if (coachOn && !fallen) {
      await consult([liveFinding("solid-read-before-peak")]);
      return;
    }
    setAdvice([]);
    setShow(false);
    const best = highestRead ?? { t: t0, reading: shown };
    const data = solidReadingData(bench, {
      start,
      highest: best.reading,
      t: Number(best.t.toFixed(1)),
      last: Number(Math.max(t0, ...run.reads.map((r) => r.t)).toFixed(1)),
      series: [{ t: 0, reading: start }, ...run.reads],
      thermometerAngle: EYE[eye],
    });
    if (!data) {
      setRefusal(t(`${P}.measure.weighFirst`));
      return;
    }
    setRefusal(undefined);
    await handle.dispatch({
      type: "record-reading",
      id: `reading-${globalThis.crypto.randomUUID().slice(0, 8)}`,
      data,
    });
  };

  /**
   * Put the block in. With the coach on, putting it in unshaken or dropping it is marked at once
   * with its reason; it goes in, so the student sees what it costs.
   */
  const putIn = async () => {
    setAdvice([]);
    await act({
      type: "transfer",
      after: Math.max(0, (clock.toBench(Date.now()) - run.lifted!) / 1000),
      shaken,
      gently,
    });
    if (coachOn && !shaken) await consult([liveFinding("solid-water-carried")]);
    else if (coachOn && !gently) await consult([liveFinding("solid-splashed")]);
  };
  /** "Fix it for me": the coach puts right what the student is stuck on. */
  const fix = async (rule: string) => {
    setShow(false);
    setAdvice([]);
    if (rule === "solid-read-before-peak") return setStatus(t(`${P}.coach.fixed.early`));
    setShaken(true);
    setGently(true);
    setStatus(t(`${P}.coach.fixed.move`));
  };
  const findingCard = (
    f: { key: string; params?: Record<string, string | number> },
    demonstrate = true,
  ) => (
    <div
      key={f.key}
      role="status"
      className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
    >
      <span className="flex items-center gap-2 font-semibold text-warn">
        <TriangleAlertIcon className="size-4" aria-hidden />
        {msg(`${f.key}.title`, f.params)}
      </span>
      <span className="text-soft">{msg(`${f.key}.detail`, f.params)}</span>
      {demonstrate && hasMessage(`${f.key}.demonstrate`) && (
        <span className="text-muted-foreground">{msg(`${f.key}.demonstrate`, f.params)}</span>
      )}
    </div>
  );
  const liveRules = Object.keys(LIVE_KEY);
  const benchAdvice = advice.filter((a) => liveRules.includes(a.finding.rule));
  const adviceCards = advice
    .filter((a) => !liveRules.includes(a.finding.rule))
    .map((a) => findingCard(a.finding, a.level === "demonstrate"));
  const nextNote = t(`${P}.next.${guide.next}` as MessageKey, {
    minutes: guide.nextReadAt ? Math.round(guide.nextReadAt / 60) : "",
  });

  const where = inside ? "calorimeter" : run.lifted !== undefined ? "air" : "beaker";
  const description = t(`${P}.bench`, {
    balance: balance === undefined ? "0.0" : balance.toFixed(1),
    where: t(`${P}.bench.${where}`),
    water: bench.water ?? 0,
    reading: deg(shown),
  });

  const weighButton = (what: Weighing) => (
    <Button
      key={what}
      variant="outline"
      className="flex-1"
      {...cue(`weigh-${what}` as typeof guide.next)}
      onClick={() => void act({ type: "weigh", what })}
    >
      {t(`${P}.weigh.${what}`)}
    </Button>
  );

  const balanceCard = (
    <div
      data-tour="balance"
      className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 border border-border bg-surface p-3.5"
    >
      <span className="flex justify-between text-sm text-muted-foreground">
        {t(`${P}.balance.title`)}
        <span className="font-mono text-foreground">
          {balance === undefined ? "0.0 g" : grams(balance)}
        </span>
      </span>
      <div className="flex flex-wrap gap-2">
        {(["solid", "empty", "filled"] as const).map(weighButton)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="flex-1"
          {...cue("fill")}
          onClick={() => void act({ type: "fill", to: bench.world.water })}
        >
          {t(`${P}.fill`)}
        </Button>
        <Button variant="outline" className="flex-1" onClick={() => void act({ type: "empty" })}>
          {t(`${P}.empty`)}
        </Button>
      </div>
      <span className="text-xs text-muted-foreground">{t(`${P}.balance.note`)}</span>
    </div>
  );

  const transferCard = (
    <div
      data-tour="move"
      className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5 border border-border bg-surface p-3.5"
    >
      <span className="text-xs text-muted-foreground">{t(`${P}.move.title`)}</span>
      {run.lifted === undefined ? (
        <Button
          className="self-start"
          disabled={bench.water === null}
          {...cue("lift")}
          onClick={() => void handle.record([{ kind: LIFTED, data: {} }])}
        >
          {t(`${P}.move.lift`)}
        </Button>
      ) : (
        <>
          <div className="flex justify-between text-sm text-muted-foreground">
            {t(`${P}.move.inAir`)}
            <span className="font-mono text-foreground">{Math.floor(inAir)} s</span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className={pressed(shaken)}
              aria-pressed={shaken}
              aria-current={auto && guide.next === "put-in" && !shaken ? "step" : undefined}
              onClick={() => setShaken(!shaken)}
            >
              {t(shaken ? `${P}.move.shaken` : `${P}.move.shake`)}
            </Button>
            <Button
              variant="outline"
              className={pressed(gently)}
              aria-pressed={gently}
              aria-current={
                auto && guide.next === "put-in" && shaken && !gently ? "step" : undefined
              }
              onClick={() => setGently(!gently)}
            >
              {t(`${P}.move.lower`)}
            </Button>
          </div>
          <Button {...cue("put-in", shaken && gently)} onClick={() => void putIn()}>
            {t(`${P}.move.putIn`)}
          </Button>
          <span className="text-xs text-muted-foreground">{t(`${P}.move.note`)}</span>
        </>
      )}
    </div>
  );

  const minutesCard = (
    <div
      data-tour="minutes"
      className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 border border-border bg-surface p-3.5"
    >
      <span className="text-xs text-muted-foreground">{t(`${P}.minutes.title`)}</span>
      <table className="border-collapse font-mono text-sm">
        <thead>
          <tr>
            <th
              scope="col"
              className="border-b border-border px-2 py-1 text-left font-sans text-xs font-medium text-muted-foreground"
            >
              t / min
            </th>
            <th
              scope="col"
              className="border-b border-border px-2 py-1 text-right font-sans text-xs font-medium text-muted-foreground"
            >
              θ / °C
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="px-2 py-1">0.0</td>
            <td className="px-2 py-1 text-right">{deg(start)}</td>
          </tr>
          {run.reads.map((r) => (
            <tr key={r.t} className={highestRead === r ? "bg-accent-wash" : undefined}>
              <td className="px-2 py-1">{(r.t / 60).toFixed(1)}</td>
              <td className="px-2 py-1 text-right">{deg(r.reading)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button
        variant="outline"
        className="self-start"
        {...cue("read")}
        onClick={() =>
          void handle.record([{ kind: READ, data: { t: Number(t0.toFixed(1)), reading: shown } }])
        }
      >
        {t(`${P}.minutes.read`)}
      </Button>
    </div>
  );

  const thermometerCard = (
    <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5 border border-border bg-surface p-3.5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted-foreground">{t(`${P}.thermometer`)}</span>
        <span className="font-mono text-[28px] leading-none">{deg(shown)} °C</span>
      </div>
      {inside && (
        <div className="flex justify-between text-sm text-muted-foreground">
          {t(`${P}.since`)}
          <span className="font-mono text-foreground">
            {t(`${P}.clock`, {
              m: Math.floor(second / 60),
              s: String(second % 60).padStart(2, "0"),
            })}
          </span>
        </div>
      )}
      <div className="flex gap-2">
        <Button
          variant="outline"
          className={pressed(bench.stirring)}
          aria-pressed={bench.stirring}
          aria-current={auto && guide.next === "stir" ? "step" : undefined}
          disabled={inside}
          onClick={() => void act({ type: "stir", on: !bench.stirring })}
        >
          {t(bench.stirring ? `${P}.stirring` : `${P}.stir`)}
        </Button>
        <Button
          variant="outline"
          className={pressed(bench.covered)}
          aria-pressed={bench.covered}
          aria-current={auto && guide.next === "lid" ? "step" : undefined}
          disabled={inside}
          onClick={() => void act({ type: "cover", on: !bench.covered })}
        >
          {t(bench.covered ? `${P}.lid.on` : `${P}.lid.off`)}
        </Button>
      </div>
      <div
        role="group"
        aria-label={t(`${P}.eye`)}
        className="flex gap-0.5 border border-border bg-surface p-0.5"
      >
        {EYES.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={eye === e}
            onClick={() => setEye(e)}
            className={
              eye === e
                ? "h-8 flex-1 bg-foreground px-3 text-sm font-medium text-background"
                : "h-8 flex-1 px-3 text-sm font-medium text-soft"
            }
          >
            {t(`${P}.eye.${e}`)}
          </button>
        ))}
      </div>
      <span className="text-xs text-muted-foreground">{t(`${P}.eyeLevel`)}</span>
    </div>
  );

  const masses = (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2 border border-border bg-background px-3.5 py-3 font-mono">
      {(
        [
          ["solid", w.solid],
          ["empty", w.empty],
          ["filled", w.filled],
        ] as const
      ).map(([what, g]) => (
        <span key={what} className="flex flex-col">
          <span className="font-sans text-xs text-muted-foreground">{t(`${P}.mass.${what}`)}</span>
          {g === undefined ? "—" : grams(g)}
        </span>
      ))}
      <span className="flex flex-col">
        <span className="font-sans text-xs text-muted-foreground">{t(`${P}.mass.start`)}</span>
        {deg(start)} °C
      </span>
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
            standard: SOLID_STANDARD_TABLE,
            templates: SOLID_TEMPLATES,
            defaultTemplate: "single",
            instruments: SOLID_INSTRUMENTS,
            defaultKind: "temperature",
            rowsNeeded: Math.max(4, tabulated?.series.length ?? 0),
            readingsSummary: tabulated
              ? tabulated.series
                  .map((p) => `${(p.t / 60).toFixed(1)} min: ${deg(p.reading)} °C`)
                  .join(" · ")
              : undefined,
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
          worstLinesOffered={false}
          below={
            advice.length > 0 || (graphMarks && solidGraphFindings.length > 0) ? (
              <div className="flex flex-col gap-3">
                {advice.length > 0 ? adviceCards : solidGraphFindings.map((f) => findingCard(f))}
              </div>
            ) : null
          }
        />
      )}
      {state.step === "analyse" && (
        <section aria-label={t("lab.analyse.label")} className="flex w-full min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 border border-border bg-surface p-4">
            <h2 className="text-sm text-muted-foreground">{t("lab.analyse.label")}</h2>
            {!rightGraph ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-soft">{t(`${P}.analyse.otherGraph`, symbols)}</p>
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
                  id="T"
                  unit="°C"
                  lead={t(`${P}.analyse.tLead`)}
                  written={answers.T}
                  expected={expected.T}
                  assist={analysisAssist}
                  marks={analysisMarks && !analysisAssist}
                  flagged={analysisFlags("T")}
                  onWrite={write("T")}
                />
                {tabulated && (
                  <AnswerLine
                    id="c"
                    unit="J kg⁻¹ K⁻¹"
                    lead={t(`${P}.analyse.cLead`, {
                      cc: H.given.calorimeter,
                      cw: H.given.water,
                      ms: (tabulated.solid / 1000).toFixed(4),
                      mc: (tabulated.empty / 1000).toFixed(4),
                      mw: ((tabulated.filled - tabulated.empty) / 1000).toFixed(4),
                      t0: deg(tabulated.start),
                      t: answerText("T", "°C").replace(" °C", ""),
                    })}
                    written={answers.c}
                    expected={expected.c}
                    assist={analysisAssist}
                    marks={analysisMarks && !analysisAssist}
                    flagged={analysisFlags("c")}
                    onWrite={write("c")}
                  />
                )}
                {uncertain &&
                  tabulated &&
                  expected.T &&
                  (() => {
                    const T = expected.T.value;
                    if (!(T > tabulated.start && T < H.boiling)) return null;
                    const c = cWithUncertainty(tabulated, T);
                    return (
                      <QuoteLine
                        symbol="c"
                        unit="J kg⁻¹ K⁻¹"
                        worked={c.uncertainty}
                        percent={(100 * c.uncertainty) / c.value}
                      />
                    );
                  })()}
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
      className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 max-md:min-h-[1200px] md:p-6"
    >
      <Meet
        method={METHOD}
        params={{
          thermometer: MIXTURES_THERMOMETER.resolution,
          cylinder: 1,
          capacity: methodOfMixtures.cylinderCapacity,
          balance: 0.1,
          mass: methodOfMixtures.calorimeter.mass * 1000,
          c: methodOfMixtures.calorimeter.specificHeatCapacity,
          hot: H.boiling,
          block: bench.world.mass,
        }}
        onDone={() => void finishStep()}
      />
    </section>
  ) : drilling ? (
    <section
      data-tour="drill"
      className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      <Drill
        readings={[
          methodOfMixtures.room,
          solidPeak(correctSolidBench(bench.world)).temperature,
        ].map((c) => Number(c.toFixed(1)))}
        onDone={() => {
          markDrillDone();
          void handle.record([{ kind: "method-of-mixtures-solid.drill", data: { done: true } }]);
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
      aria-label={t("experiments.mixtures.figure")}
      className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-4 pt-6 pb-10 md:px-6"
    >
      <div className="flex w-full max-w-[1100px] flex-col">
        <span className="text-xs text-muted-foreground">{t(`${P}.fig.label`)}</span>
        <span className="font-semibold">{t(`${P}.fig.${where}`)}</span>
      </div>
      <div className="flex w-full flex-col items-center gap-4 2xl:flex-row 2xl:items-start 2xl:justify-center">
        <BenchStage
          camera={{ experimentId: H.id, step: state.step, frame: SOLID_FRAMES[state.step] }}
          figure={{
            parts: onBench,
            water: { calorimeter: bench.water ?? 0, beaker: inside ? 110 : 120 },
            thermometer: solidThermometer(bench, t0),
            covered: bench.covered,
            stroke: bench.stirring && inside ? (Math.sin(benchNow / 160) + 1) / 2 : 0,
            block: where,
            wet: bench.transfer ? !bench.transfer.shaken : !shaken && run.lifted !== undefined,
            display: balance === undefined ? "0.0" : balance.toFixed(1),
            flame: !inside,
            ...(labels ? { letters: LETTERS } : {}),
            label: description,
          }}
          reserve={measuring ? 520 : 320}
        />
        {(building || measuring) && (
          <div className="w-full max-w-[220px] 2xl:w-48">
            <CloseUp
              reading={solidThermometer(bench, t0)}
              seem={parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE[eye])}
              caption={t(`${P}.closeUp`)}
            />
          </div>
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
      <div className="flex w-full max-w-[1100px] flex-wrap items-stretch gap-4">
        {building && balanceCard}
        {measuring && !inside && transferCard}
        {measuring && inside && minutesCard}
        {(building || measuring) && thermometerCard}
      </div>
      {labels && (
        <figure
          aria-label={t("experiments.mixtures.labels.key")}
          className="w-full max-w-[920px] border border-border bg-surface px-3.5 py-3 text-sm"
        >
          <figcaption className="font-semibold">{t("experiments.mixtures.labels.key")}</figcaption>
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

  if (stepIndex >= STEPS.indexOf("build") && !later) return null;
  return (
    <LabFrame
      benchLabels={loadBenchLabels}
      lesson={SOLID_LESSON}
      live={liveReadings(SOLID_LIVE, state.readings)}
      // m, the solid as the balance weighed it, once it is weighed.
      {...(w.solid === undefined ? {} : { liveSetting: w.solid })}
      snapshot={snaps.snapshot}
      snapshotsTaken={snaps.taken}
      experimentId={H.id}
      handle={handle}
      audio={audio}
      uncertain={uncertain}
      setUncertain={setUncertain}
      advice={advice}
      spokenStep={spokenStepFor(P)}
      playback={{
        tools,
        clock: clock.controls,
        // The header's reset: empty the calorimeter and start the run again.
        onReset: () =>
          void (async () => {
            setAdvice([]);
            setShow(false);
            await act({ type: "empty" });
          })(),
      }}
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
                className="flex flex-col gap-2"
                role="group"
                aria-label={t(`${P}.predict.title`)}
              >
                {(["solid", "water", "same"] as const).map((c) => (
                  <Button
                    key={c}
                    variant={prediction === c ? "default" : "outline"}
                    aria-pressed={prediction === c}
                    onClick={() => void handle.record([{ kind: PREDICT, data: { choice: c } }])}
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
                {t("experiments.mixtures.shelf.bench")}
              </h2>
              <span className="font-mono text-sm text-muted-foreground">
                {t("experiments.mixtures.shelf.count", {
                  n: shelf.picked.size,
                  total: APPARATUS.length,
                })}
              </span>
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
                {t("experiments.mixtures.shelf.start")}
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
                  {nextNote}
                </p>
              )}
              <div className="flex flex-col gap-1.5">
                <CheckItem n={1} state={w.solid !== undefined ? "done" : "current"}>
                  {t(`${P}.build.solid`)}
                </CheckItem>
                <CheckItem
                  n={2}
                  state={
                    w.empty !== undefined ? "done" : w.solid !== undefined ? "current" : "todo"
                  }
                >
                  {t(`${P}.build.empty`)}
                </CheckItem>
                <CheckItem
                  n={3}
                  state={
                    w.filled !== undefined ? "done" : w.empty !== undefined ? "current" : "todo"
                  }
                >
                  {t(`${P}.build.filled`)}
                </CheckItem>
                <CheckItem n={4} state={bench.covered ? "done" : allWeighed ? "current" : "todo"}>
                  {t(`${P}.build.lid`)}
                </CheckItem>
              </div>
              {masses}
              {adviceCards}
              <Button onClick={() => void finishStep()}>{t("lab.steps.finishBuilding")}</Button>
            </>
          )}
          {state.step === "check" && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.check.title`)}
              </h2>
              {masses}
              {!allWeighed && <p className="text-soft">{t(`${P}.check.weigh`)}</p>}
              {allWeighed && !bench.covered && <p className="text-soft">{t(`${P}.build.lid`)}</p>}
              {setUpRight && (
                <p className="text-soft">
                  {t(`${P}.check.right`, { water: deg((w.filled ?? 0) - (w.empty ?? 0)) })}
                </p>
              )}
              {!setUpRight && (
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
                {t(
                  inside
                    ? wet && measureMarks
                      ? `${P}.measure.wetTitle`
                      : `${P}.measure.readTitle`
                    : `${P}.measure.moveTitle`,
                )}
              </h2>
              <p className="text-soft">
                {t(inside ? `${P}.measure.readText` : `${P}.measure.moveText`)}
              </p>
              {coachOn && (
                <p
                  data-next-reading
                  className="border border-primary bg-accent-wash px-3.5 py-2.5 text-sm"
                >
                  {nextNote}
                </p>
              )}
              <div className="flex flex-col gap-1.5">
                <CheckItem n={1} state="done">
                  {t(`${P}.measure.step1`)}
                </CheckItem>
                <CheckItem n={2} state={inside ? "done" : "current"}>
                  {t(`${P}.measure.step2`)}
                </CheckItem>
                <CheckItem n={3} state={inside ? "current" : "todo"}>
                  {t(`${P}.measure.step3`)}
                </CheckItem>
              </div>
              {masses}
              {inside && measureMarks && fallen && highestRead && (
                <div
                  role="status"
                  className="flex flex-col gap-2.5 border border-border bg-background p-3.5"
                >
                  <span className="font-semibold">{t(`${P}.measure.fallen.title`)}</span>
                  <span className="text-soft">
                    {t(`${P}.measure.fallen.detail`, { highest: deg(highestRead.reading) })}
                  </span>
                </div>
              )}
              {inside &&
                measureMarks &&
                wet &&
                findingCard({ key: `${P}.measure.wet`, params: wet.params ?? {} })}
              {inside && (
                <Button className="self-start" {...cue("take")} onClick={() => void takeReading()}>
                  {t(`${P}.measure.take`)}
                </Button>
              )}
              {measureMarks && procedure.map((f) => findingCard(f))}
              {adviceCards}
              {inside && (
                <Button variant="outline" onClick={() => void act({ type: "empty" })}>
                  {t(`${P}.measure.again`)}
                </Button>
              )}
              <div className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground">{t(`${P}.measure.runs`)}</span>
                {readings.length ? (
                  <ol className="flex flex-col gap-0.5 font-mono text-sm">
                    {readings.map((r, i) => (
                      <li key={r.id}>
                        {t(`${P}.measure.run`, {
                          n: i + 1,
                          start: deg(r.start),
                          highest: deg(r.highest),
                        })}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <span className="text-sm text-soft">{t(`${P}.measure.none`)}</span>
                )}
              </div>
              <Button
                disabled={!readings.length}
                onClick={() => void finishChecked(procedure, `measure:${readings.length}`)}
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
                  ? t(`${P}.conclude.text`, {
                      c: answerText("c", "J kg⁻¹ K⁻¹"),
                      metal: t(`${P}.metal.${metal?.id ?? "copper"}` as MessageKey),
                      true: metal?.c ?? 0,
                    })
                  : t("report.openHint")}
              </p>
              {state.step === "report" && (
                <Link
                  href={`/lab/${H.id}/report`}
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
                  (state.step === "check" && !setUpRight)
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
            <span className="text-center font-mono text-[18px]">
              m_s c_s (T_s − T) = (m_c c_c + m_w c_w)(T − T₀)
            </span>
          </div>
          <p className="text-soft">{t(`${P}.explain.given`)}</p>
          <Link
            href={`/lab/${H.id}/sheets`}
            className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("sheets.link")}
          </Link>
          <Link
            href={`/lab/${H.id}/check`}
            className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("labData.check.link")}
          </Link>
          {handle.attempt.mode !== "exam" && (
            <Link
              href={`/lab/${H.id}/exam`}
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
