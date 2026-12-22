"use client";

import {
  decimalsForResolution,
  fillDerived,
  fitLine,
  formulaUnitFindings,
  tableUncertainties,
  parseTable,
  runRules,
  TABLE_RULES,
  GRAPH_RULES,
  pointsFor,
  toTableView,
  type Finding,
} from "@pa/analysis";
import { PENDULUM_ART, snapSlot } from "@pa/apparatus";
import {
  answersProjection,
  coach,
  coachIsOn,
  helpLevelFor,
  frontier,
  replay,
  writeAnswer,
  STEPS,
  visibleSnapshots,
  type Advice,
  type HelpLevel,
  type Step,
} from "@pa/engine";
import type { Skill } from "@pa/analysis";
import {
  allAtOneLength,
  ANALYSIS_RULES,
  asReading,
  assembled,
  type Assembly,
  ASSEMBLY_RULES,
  type AssemblyCommand,
  assemblyProjection,
  benchPeriod,
  bobAngle,
  carriedBy,
  CORRECT_ASSEMBLY,
  countedFromOne,
  decideAssembly,
  EMPTY_ASSEMBLY,
  expectedAnswers,
  lengthProjection,
  LENGTHS,
  nextPart,
  nextReading,
  passTimes,
  PENDULUM_FORMULAS,
  PENDULUM_INSTRUMENTS,
  PENDULUM_PARTS,
  PENDULUM_PLOT,
  PENDULUM_STANDARD_TABLE,
  PENDULUM_TEMPLATES,
  type PendulumPart,
  type PendulumReading,
  type PendulumScenario,
  type PendulumSlot,
  plotsTSquaredAgainstL,
  READING_PLAN,
  readingsIntoTable,
  readySlots,
  recordedTime,
  scenarioProjection,
  setLength,
  simplePendulum,
  tableForReadings,
  swingsTimed,
  type TimedReading,
  type Timing,
  TIMING_RULES,
  waitsFor,
  whatIfStart,
  WIDE_SWING_DEG,
} from "@pa/experiments";
import { liveReadings } from "@pa/experiments/live-tiles";
import { PENDULUM_LIVE } from "@pa/experiments/live-tiles-pendulum";
import { PENDULUM_LESSON } from "@pa/experiments/lesson-pendulum";
import { PENDULUM_FRAMES } from "@pa/experiments/step-frames-pendulum";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import { ANTICIPATED_EVENT, DEFAULT_ENVIRONMENT } from "@pa/instruments";
import { placeById } from "@pa/physics";
import { cn, LogoLoader } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { TooltipProvider } from "@pa/ui/components/tooltip";
import { LayersIcon, SearchIcon, TriangleAlertIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  benchDescription,
  DragGhost,
  listParts,
  partThe,
  slotPhrase,
  slotsFor,
  toFigure,
  useDragPart,
} from "./build";
import { countTries, offersFix } from "./coach-tries";
import { useDeviceFlag } from "./drills/use-device-flag";
import { PreciseControl } from "./precise-control";
import { shelfName, shelfState } from "./shelf-state";
import { CheckItem, Rich } from "./parts";
import { shownNeighbour } from "./lab-steps";
import { FormulaBox, Sym } from "./formula";
import { graphColumnsFor, graphView, headingFor, useGraph } from "./graph-sheet";
import {
  AnalysePanel,
  ApparatusShelf,
  BenchStage,
  GraphPanel,
  MeetApparatus,
  PartsTray,
  PendulumWhatIf,
  ReadingsTable,
  SkillDrill,
  TableBuilder,
} from "./lazy-panels";
import { flagsFor, useTable } from "./table-builder";
import { backToPractice, startWhatIf, useAttempt } from "./use-attempt";
import { LabFrame, spokenStepFor } from "./lab-frame";
import { aboutLabsDrawing, lessonStep } from "./lesson-progress";
import { useAudio } from "./use-audio";

import { Clocked, useBenchClock, useClockTime, type BenchClock } from "./use-bench-clock";
import { newSnapshotId, snapshotKindFor, useSnapshots } from "./use-snapshots";
import { useUncertainties } from "./use-uncertainties";

/** Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): loaded after the bench. */
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-pendulum").then((m) => m.PENDULUM_LABELS);

const E = simplePendulum;
const msg = (key: string, params?: Record<string, string | number>) =>
  hasMessage(key) ? t(key, params) : key;
const stepName = (s: Step) => t(`lab.steps.${s}` as MessageKey);
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** Where the magnifier starts: over the split cork, the part the mockup's callout points at. */
const LENS_START = { x: PENDULUM_ART.anchors.cork![0], y: PENDULUM_ART.anchors.cork![1] };
/** Numbers the parts' descriptions quote, all from the packages (AGENTS.md rule 1). */
const WHAT_PARAMS = {
  leastCount: E.stopwatch.resolution,
  reaction: ANTICIPATED_EVENT.meanDelay,
  swings: E.swings,
};
/** Table rules the coach may raise while the student is still writing the table in. */
const LIVE_TABLE_RULES = [
  "table-heading-unit",
  "table-unreadable",
  "table-inconsistent-decimals",
  "table-precision-vs-instrument",
  "table-mean-decimals",
  "table-unit-slip",
  "table-derived-arithmetic",
];
const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const newRowId = () => `row-${globalThis.crypto.randomUUID().slice(0, 8)}`;

/** What the coach says on arriving at a step, and what Read aloud reads. */
/** The swings to time, for the lesson details' words. */
const LESSON_PARAMS = { swings: E.swings };
const stepLine = spokenStepFor("experiments.simple-pendulum", { swings: E.swings });
const spokenStep = (s: Step) =>
  s === "conclude"
    ? `${stepName(s)}. ${t("report.concludeHint")}`
    : s === "report"
      ? `${stepName(s)}. ${t("report.openHint")}`
      : stepLine(s);

export { snapshotKindFor };

export function LabScreen() {
  const handle = useAttempt(E.id);
  const [uncertain, setUncertain] = useUncertainties();
  const clock = useBenchClock();
  const audio = useAudio();
  // The audio callbacks are stable, so effects can list them without running every frame.
  const { say: speak, count: countAloud, sound: playSound } = audio;
  // A what-if attempt (ai-tutor-brief.md) runs its scenario: the place's g and the swing it sets.
  // Any other attempt runs the lab's hidden world.
  const scenario = useMemo(
    () => (handle ? replay(scenarioProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );
  const whatIfRun = handle?.attempt.mode === "what-if";
  const g = scenario ? placeById(scenario.place).g : DEFAULT_ENVIRONMENT.g;
  // How far the student pulls the bob aside before letting go; a what-if scenario sets it.
  const [pulledDeg, setPulledDeg] = useState<number>(E.amplitudeDeg);
  const amplitudeDeg = scenario?.amplitudeDeg ?? pulledDeg;
  const results = useTable(handle);
  const plot = useGraph(handle);
  const shots = useSnapshots(handle);
  // The skill drill is offered once on this device (drills/skill-drill.tsx).
  const [drillDone, markDrillDone] = useDeviceFlag(`drill:lab:${E.id}`);
  const [snapshotsTaken, setSnapshotsTaken] = useState<{ n: number; at: number }>();
  const [checkedGraph, setCheckedGraph] = useState<string>();
  const [checkedAnalysis, setCheckedAnalysis] = useState<string>();
  // Predict: the student's guess, kept as an event like the other practicals'.
  const prediction = useMemo(() => {
    const e = handle?.events.findLast((x) => x.kind === "simple-pendulum.predict");
    const c = (e?.data as { choice?: string } | null)?.choice;
    return c === "longer" || c === "shorter" || c === "same" ? c : undefined;
  }, [handle]);
  const answers = useMemo(
    () => (handle ? replay(answersProjection, handle.attempt, handle.events) : {}),
    [handle],
  );

  const [timing, setTiming] = useState<Timing | undefined>();
  const [advice, setAdvice] = useState<Advice[]>([]);
  // How many times the coach has raised each mistake in this attempt (rule id to count).
  const [tries, setTries] = useState<Record<string, number>>({});
  const [labels, setLabels] = useState(true);
  const [demoFrom, setDemoFrom] = useState<number | undefined>();
  // What if (ai-tutor-brief.md decision 6): open, and opened at least once (it then stays
  // mounted, so it can close smoothly and keep the student's scenario).
  const [whatIf, setWhatIf] = useState({ open: false, used: false });
  const openWhatIf = useCallback(() => setWhatIf({ open: true, used: true }), []);
  // Rules the coach has already acted on during this timing: a mistake counts once, however
  // many times the rules are re-checked while the student carries on counting.
  const acted = useRef(new Set<string>());

  // Building: the part in hand, what the bench last said, the magnifier, the slot the coach is
  // showing, and the set-up the coach last saw at "Finish building" (pressing again with it
  // unchanged carries on: findings never block a step).
  const [held, setHeld] = useState<PendulumPart>();
  const [buildStatus, setBuildStatus] = useState<string>();
  const [lens, setLens] = useState<{ x: number; y: number }>();
  const [demoSlot, setDemoSlot] = useState<PendulumSlot>();
  const [checkedBuild, setCheckedBuild] = useState<string>();
  const benchBox = useRef<HTMLDivElement>(null);
  const heldNow = useRef<PendulumPart | undefined>(undefined);
  useEffect(() => {
    heldNow.current = held;
  }, [held]);

  const state = handle?.state;
  const assembly = useMemo(
    () => (handle ? replay(assemblyProjection, handle.attempt, handle.events) : EMPTY_ASSEMBLY),
    [handle],
  );
  const building = state?.step === "build" && !state.completed.includes("build");
  // The length the bench is set to, and the period that follows from it (packages/physics).
  const length = useMemo(
    () => (handle ? replay(lengthProjection, handle.attempt, handle.events) : E.length),
    [handle],
  );
  const period = useMemo(() => benchPeriod(g, length, amplitudeDeg), [g, length, amplitudeDeg]);
  const [checkedTable, setCheckedTable] = useState<string>();
  const running = timing !== undefined && timing.stoppedAt === undefined;

  // Snapshots: the camera (or C) takes one of what the step shows; finishing a step takes one
  // automatically. The bench keeps its clock and the stopwatch's reading, so the figure shows the
  // bob where it was.
  const runSnapshot = shots.run;
  const snapshotsNow = shots.now;
  const takeSnapshot = useCallback(
    async (auto?: string) => {
      if (!handle) return;
      const step = handle.state.step;
      const kind = snapshotKindFor(step);
      const time = clock.now();
      const stopwatch = !timing
        ? 0
        : timing.stoppedAt !== undefined
          ? recordedTime(timing)!
          : Math.max(0, time - timing.startedAt);
      const taken = await runSnapshot({
        type: "take",
        id: newSnapshotId(),
        kind,
        step,
        caption: auto ?? t(`lab.snapshot.yours.${kind}` as MessageKey),
        auto: auto !== undefined,
        ...(kind === "bench" ? { bench: { time, stopwatch } } : {}),
      });
      if (taken) setSnapshotsTaken({ n: visibleSnapshots(snapshotsNow()).length, at: Date.now() });
    },
    [handle, clock, timing, runSnapshot, snapshotsNow],
  );

  const consult = useCallback(
    async (
      findings: Finding[],
      moment: "live" | "step-exit" | "asked",
      // A mistake made on the bench (building, timing) is marked at once at Auto.
      onBench = false,
    ) => {
      if (!handle) return;
      const out = coach(handle.state, findings, moment, onBench ? { liveFloor: "hint" } : {});
      await handle.record(out.events);
      if (out.advice.length || moment !== "live") setAdvice(out.advice);
      // Each time the coach raises a mistake is a try; from the second, it offers to fix it.
      if (out.advice.length)
        setTries((now) =>
          countTries(
            now,
            out.advice.map((a) => a.finding.rule),
          ),
        );
      if (out.advice.some((a) => a.level === "demonstrate")) setDemoFrom(clock.now());
    },
    [handle, clock],
  );

  const findingsFor = useCallback(
    (tm: Timing) => runRules(TIMING_RULES, { timing: tm, period, g, amplitudeDeg, length }),
    [period, g, amplitudeDeg, length],
  );

  const start = useCallback(() => {
    setAdvice([]);
    acted.current = new Set();
    setTiming({ startedAt: clock.now(), counts: [] });
    playSound("stopwatch");
    // The pass the stopwatch starts on is zero (the count-along says so).
    countAloud("0");
  }, [clock, playSound, countAloud]);

  const countPass = useCallback(() => {
    if (!timing || timing.stoppedAt !== undefined) return;
    const next = { ...timing, counts: [...timing.counts, clock.now()] };
    setTiming(next);
    const fresh = findingsFor(next).filter((f) => !acted.current.has(f.rule));
    fresh.forEach((f) => acted.current.add(f.rule));
    if (fresh.length) void consult(fresh, "live", true);
  }, [timing, clock, consult, findingsFor]);

  const stop = useCallback(async () => {
    if (!handle || !timing || timing.stoppedAt !== undefined) return;
    const done = { ...timing, stoppedAt: clock.now() };
    setTiming(done);
    playSound("stopwatch");
    speak(t("lab.audio.reading", { t: recordedTime(done)!.toFixed(2) }), "status");
    await handle.dispatch({
      type: "record-reading",
      id: globalThis.crypto.randomUUID(),
      data: {
        t: recordedTime(done)!,
        count: done.counts.length,
        countedFromOne: countedFromOne(done, period),
        l: length,
      },
    });
    await consult(findingsFor(done), "step-exit");
  }, [handle, timing, clock, period, length, consult, findingsFor, playSound, speak]);

  const tryAgain = useCallback(async () => {
    const last = state?.readings.at(-1);
    if (handle && last && timing?.stoppedAt !== undefined)
      await handle.dispatch({ type: "delete-reading", id: last.id });
    setTiming(undefined);
    setAdvice([]);
    setDemoFrom(undefined);
    clock.reset();
  }, [handle, state, timing, clock]);

  const showMe = useCallback(
    async (a: Advice) => {
      setDemoFrom(clock.now());
      await handle?.record([
        {
          kind: "coach.hint",
          data: {
            hint: a.finding.key,
            rule: a.finding.rule,
            skill: a.finding.skill,
            level: "demonstrate",
          },
        },
      ]);
    },
    [handle, clock],
  );

  /*
   * The bench including changes still being saved. A quick student can pick the next part
   * before the last one is stored; deciding against this keeps every tap honest. It follows the
   * stored events again whenever nothing is waiting to be saved.
   */
  const bench = useRef<Assembly>(EMPTY_ASSEMBLY);
  const saving = useRef(0);
  useEffect(() => {
    if (saving.current === 0) bench.current = assembly;
  }, [assembly]);
  const benchNow = useCallback(() => bench.current, []);

  const changeBench = useCallback(
    async (command: AssemblyCommand) => {
      if (!handle) return false;
      const decision = decideAssembly(bench.current, command);
      if (!decision.ok) return false;
      bench.current = decision.events.reduce(
        (a, e) =>
          assemblyProjection.apply(a, { ...e, id: "", attemptId: "", seq: 0, device: "", at: 0 }),
        bench.current,
      );
      saving.current += 1;
      try {
        await handle.record(decision.events);
      } finally {
        saving.current -= 1;
      }
      return true;
    },
    [handle],
  );

  const place = useCallback(
    async (part: PendulumPart, slot: PendulumSlot) => {
      // Let go at once: the student may pick the next part before the bench has saved.
      setHeld((h) => (h === part ? undefined : h));
      if (!(await changeBench({ type: "place-part", part, slot }))) return;

      setDemoSlot(undefined);
      setCheckedBuild(undefined);
      if (heldNow.current === undefined)
        setBuildStatus(t("lab.build.placed", { part: partThe(part), slot: slotPhrase(slot) }));
      const after = benchNow();
      // The slot button has gone: carry focus on to the next part in the tray, or the finish.
      const following = nextPart(after);
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(
            following ? `[data-part="${following}"] button` : "[data-finish-building]",
          )
          ?.focus(),
      );
      const fresh = runRules(ASSEMBLY_RULES, { assembly: after }).filter(
        (f) => !acted.current.has(f.rule),
      );
      fresh.forEach((f) => acted.current.add(f.rule));
      if (fresh.length) await consult(fresh, "live", true);
    },
    [changeBench, benchNow, consult],
  );

  const takeOff = useCallback(
    async (part: PendulumPart) => {
      const before = benchNow();
      const going = [part, ...carriedBy(before, part)];
      if (!(await changeBench({ type: "remove-part", part }))) return;
      setBuildStatus(t("lab.build.returned", { list: listParts(going) }));
      // Mistakes in what came off no longer stand; the coach may raise them again if repeated.
      const after = runRules(ASSEMBLY_RULES, {
        assembly: benchNow(),
      }).map((f) => f.rule);
      setAdvice((list) =>
        list.filter((a) => a.finding.skill !== "apparatus" || after.includes(a.finding.rule)),
      );
      for (const rule of [...acted.current]) if (!after.includes(rule)) acted.current.delete(rule);
      setDemoSlot(undefined);
      setCheckedBuild(undefined);
    },
    [changeBench, benchNow],
  );

  const pick = useCallback(
    (part: PendulumPart) => {
      if (held === part) {
        setHeld(undefined);
        setBuildStatus(t("lab.build.returned", { list: partThe(part) }));
        return;
      }
      const now = benchNow();
      if (readySlots(now, part).length === 0) {
        const needs = waitsFor(now, part);
        setHeld(undefined);
        if (needs)
          setBuildStatus(
            capitalise(t("lab.build.notYet", { part: partThe(part), needs: partThe(needs) })),
          );
        return;
      }
      setHeld(part);
      setBuildStatus(
        `${t("lab.build.holding", { part: partThe(part) })} ${t(
          `experiments.simple-pendulum.parts.${part}.what` as MessageKey,
          WHAT_PARAMS,
        )}`,
      );
    },
    [held, benchNow],
  );

  const drop = useCallback(
    (part: PendulumPart, x: number, y: number) => {
      const box = benchBox.current;
      const now = benchNow();
      const slots = readySlots(now, part);
      const slot = box ? snapSlot(toFigure(box, x, y), slots, now) : undefined;
      if (slot) void place(part, slot);
      else if (slots.length === 0) pick(part);
      else {
        setHeld(undefined);
        setBuildStatus(t("lab.build.missed", { part: partThe(part) }));
      }
    },
    [benchNow, place, pick],
  );
  const dragging = useDragPart(drop);

  const resetBench = useCallback(async () => {
    for (const p of ["base", "watch"] as const) if (benchNow()[p]) await takeOff(p);
    setHeld(undefined);
    setAdvice([]);
    setBuildStatus(undefined);
  }, [benchNow, takeOff]);

  // Keyboard, anywhere outside a form field: M turns the magnifier on and off; Escape puts back
  // the part in hand.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, select, textarea, [contenteditable]")) return;
      const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
      if ((e.key === "m" || e.key === "M") && plain) {
        e.preventDefault();
        setLens((l) => (l ? undefined : LENS_START));
      } else if (e.key === "Escape" && held) {
        e.preventDefault();
        const part = held;
        setHeld(undefined);
        setBuildStatus(t("lab.build.returned", { list: partThe(part) }));
        document.querySelector<HTMLElement>(`[data-part="${part}"] button`)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [held]);

  // Keyboard: S starts and stops the stopwatch, Space counts a pass (only while measuring).
  useEffect(() => {
    if (state?.step !== "measure") return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, select, textarea, [contenteditable]")) return;
      if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        void (running ? stop() : start());
      } else if (e.key === " " && running) {
        e.preventDefault();
        countPass();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state?.step, running, start, stop, countPass]);

  // What the bench says as the student builds, for those who asked for everything.
  useEffect(() => {
    if (buildStatus) speak(buildStatus, "status");
  }, [buildStatus, speak]);

  const runningSince = timing && timing.stoppedAt === undefined ? timing.startedAt : undefined;

  // The step strip's props stay the same until a step changes, so a tap on Start, Count a pass
  // or Stop does not draw the strip again (master plan, "Performance budgets").
  const stepOpen = useCallback(
    (s: Step) =>
      state !== undefined &&
      STEPS.indexOf(s) <= STEPS.indexOf(frontier(state)) &&
      // A what-if is not marked: Conclude and Report stay closed.
      !(whatIfRun && (s === "conclude" || s === "report")),
    [state, whatIfRun],
  );
  const reviewOpen = !whatIfRun && (state?.completed.includes("analyse") ?? false);
  const review = useMemo(() => ({ href: `/lab/${E.id}/review`, open: reviewOpen }), [reviewOpen]);

  // The header's two actions, the same function from render to render: each does what the lab
  // would do at the moment of the press.
  const actions = useRef({ building, resetBench, tryAgain });
  useLayoutEffect(() => {
    actions.current = { building, resetBench, tryAgain };
  });
  const onReset = useCallback(() => {
    const a = actions.current;
    void (a.building ? a.resetBench() : a.tryAgain());
  }, []);
  // The playback bar's own toggles, and the playback itself: the same objects until one of
  // their settings changes, so the frame's header is not drawn again at every tap.
  const tools = useMemo(
    () => (
      <>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("lab.playback.labels")}
          aria-pressed={labels}
          onClick={() => setLabels((v) => !v)}
        >
          <LayersIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("lab.magnifier.label")}
          aria-pressed={lens !== undefined}
          aria-keyshortcuts="M"
          onClick={() => setLens((l) => (l ? undefined : LENS_START))}
        >
          <SearchIcon />
        </Button>
      </>
    ),
    [labels, lens],
  );
  const { playing, setPlaying, speed, nextSpeed } = clock;
  const playback = useMemo(
    () => ({ clock: { playing, setPlaying, speed, nextSpeed }, onReset, tools }),
    [playing, setPlaying, speed, nextSpeed, onReset, tools],
  );

  if (!handle || !state) {
    return <LogoLoader fullScreen label={t("lab.loading")} />;
  }

  const readings = state.readings
    .map(asReading)
    .filter((r): r is PendulumReading => r !== undefined);
  const byLength = (list: readonly PendulumReading[]) =>
    [...new Set(list.map((r) => r.l))]
      .map((l) =>
        t("lab.readout.atLength", {
          length: l.toFixed(3),
          list: list
            .filter((r) => r.l === l)
            .map((r) => `${r.t.toFixed(2)} s`)
            .join(", "),
        }),
      )
      .join(" · ");

  // The results table. At Auto the means and worked-out columns are filled in for the student;
  // at Auto and Check my work each cell is ticked or flagged as they go; On my own shows only
  // what the coach says when asked (master plan, "Assist levels").
  const table = results.table;
  // Help levels per skill (master plan, "Assist levels"): each part of the lab asks the level
  // for its own skill, which follows the overall level unless it was set on its own.
  const levelFor = (skill: Skill): HelpLevel =>
    coachIsOn(state) ? helpLevelFor(state, skill) : "on-my-own";
  // Guided measuring: at Auto and Check my work the coach names the next reading.
  const plan = nextReading(readings, length);
  const guideOn = coachIsOn(state) && levelFor("measurement") !== "on-my-own";
  const tableAssist = levelFor("tabulation") === "auto";
  const tableMarks = levelFor("tabulation") !== "on-my-own";
  const graphAssist = levelFor("graph") === "auto";
  const graphMarks = levelFor("graph") !== "on-my-own";
  const analysisAssist = levelFor("analysis") === "auto";
  const analysisMarks = levelFor("analysis") !== "on-my-own";
  const shownTable = tableAssist ? fillDerived(table) : table;
  const checkTable = (design = shownTable) =>
    design.layout
      ? runRules(TABLE_RULES, { table: parseTable(toTableView(design)), plot: PENDULUM_PLOT })
      : [];
  // The table checks, and the dimension check on the student's formula columns.
  const tableFindings = [...checkTable(), ...(table.layout ? formulaUnitFindings(table) : [])];
  const tableFlags = flagsFor(
    tableMarks
      ? tableFindings.filter((f) => f.severity !== "good")
      : advice.map((a) => a.finding).filter((f) => f.skill === "tabulation"),
  );
  const rowOf = (f: { rows?: readonly string[] }) => {
    const i = table.rows.findIndex((r) => r.id === f.rows?.[0]);
    return i >= 0 ? i + 1 : "";
  };

  const tableCommitted = () => {
    if (!tableAssist) return;
    const now = results.now();
    const fresh = checkTable({
      ...fillDerived(now),
      layout: now.layout,
      template: now.template,
    }).filter((f) => LIVE_TABLE_RULES.includes(f.rule) && !acted.current.has(f.rule));
    fresh.forEach((f) => acted.current.add(f.rule));
    if (fresh.length) void consult(fresh, "live");
  };

  const fillReadings = async () => {
    // Every timing finds a place: a length timed more often than the table has repeats widens it.
    const before = results.now();
    const wide = tableForReadings(before, readings);
    if (wide !== before) await results.run([{ type: "set-columns", columns: wide.columns }]);
    const now = results.now();
    const cells = readingsIntoTable(now, readings, newRowId);
    const newRows = [...new Set(cells.map((c) => c.row))].filter(
      (id) => !now.rows.some((r) => r.id === id),
    );
    void results.run([
      ...newRows.map((id) => ({ type: "add-row" as const, id })),
      ...cells.map((c) => ({ type: "set-cell" as const, ...c })),
    ]);
  };

  const stepIndex = STEPS.indexOf(state.step);
  // What the stopwatch shows at a bench time: the recorded reading once stopped.
  const shownTimeAt = (time: number) =>
    timing?.stoppedAt !== undefined
      ? recordedTime(timing)!
      : Math.max(0, timing ? time - timing.startedAt : 0);

  // The coach's demonstration: count 0, 1, 2 beside the mark on the next three passes.
  const markLabelAt = (time: number) => {
    if (demoFrom === undefined) return undefined;
    const passes = passTimes(demoFrom, 3, period);
    const k = passes.findIndex((p) => time >= p && time < p + 0.45 * period);
    return k >= 0 ? t("experiments.simple-pendulum.demo.count", { n: k }) : undefined;
  };

  const subStep = (n: 1 | 2 | 3 | 4): "done" | "current" | "todo" => {
    const readings = state.readings.length;
    if (n === 1) return "done";
    if (n === 2) return running || readings > 0 ? "done" : "current";
    if (n === 3) return readings > 0 && !running ? "done" : running ? "current" : "todo";
    return readings > 1 ? "done" : readings === 1 && !running ? "current" : "todo";
  };

  // The next step the lab shows. Going on asks for the very next step: the attempt is carried on
  // past any step the lab leaves out (use-attempt.ts).
  const after = shownNeighbour(E.id, state.step, 1);
  const goOn = () => handle.dispatch({ type: "go-to-step", step: STEPS[stepIndex + 1]! });
  // A what-if stops after Analyse: there is no conclusion or report to write.
  const next = whatIfRun && (after === "conclude" || after === "report") ? undefined : after;
  const finishStep = async (
    open: Parameters<typeof lessonStep>[1] = [],
    labs: Parameters<typeof lessonStep>[2] = [],
  ) => {
    // The first time a step is finished, its snapshot goes in the notebook.
    const auto = autoCaption(state.step);
    if (auto && !state.completed.includes(state.step)) await takeSnapshot(auto);
    // What the lesson details tick from: the step, and any mistake still open as it is finished.
    await handle.dispatch({ type: "complete-step" }, [lessonStep(state.step, open, labs)]);
    if (next) await goOn();
    setAdvice([]);
    setHeld(undefined);
    setBuildStatus(undefined);
    setDemoSlot(undefined);
  };

  // A timing mistake is open while a reading that timed fewer than the 20 swings is still in the
  // table (counted from one, or stopped early), or while the bob is still pulled aside too far.
  const openTimings = [
    ...(amplitudeDeg >= WIDE_SWING_DEG ? ["pendulum-wide-swing"] : []),
    ...state.readings.flatMap((r) => {
      const timed = r.data as unknown as TimedReading;
      if (swingsTimed(timed) >= E.swings) return [];
      return [timed.countedFromOne ? "pendulum-count-from-one" : "pendulum-stopped-early"];
    }),
  ].map((rule) => ({ rule, skill: "measurement", severity: "error" }) as const);

  const finishBuilding = async () => {
    const signature = JSON.stringify(assembly);
    const findings = runRules(ASSEMBLY_RULES, { assembly });
    if (findings.length && checkedBuild !== signature) {
      setCheckedBuild(signature);
      const out = coach(handle.state, findings, "step-exit");
      await handle.record(out.events);
      setAdvice(out.advice);
      // Raised again at Finish building, it is a try too: from the second, the coach can fix it.
      if (out.advice.length) {
        setTries((now) =>
          countTries(
            now,
            out.advice.map((a) => a.finding.rule),
          ),
        );
        return;
      }
    }
    await finishStep(findings);
  };

  // The graph (step 7): T² against l by default, or any two columns the student picks.
  const numericColumns = table.columns.filter((c) => c.role !== "notes");
  const graphColumns = graphColumnsFor(plot.graph, table.columns, PENDULUM_PLOT);
  const columnFor = (id: string) => table.columns.find((c) => c.id === id);
  function autoCaption(s: Step): string | undefined {
    if (s === "build") return t("lab.snapshot.auto.build");
    if (s === "measure") return t("lab.snapshot.auto.measure");
    if (s === "tabulate") return t("lab.snapshot.auto.tabulate");
    if (s === "plot")
      return t("lab.snapshot.auto.plot", {
        y: columnFor(graphColumns.y)?.symbol ?? graphColumns.y,
        x: columnFor(graphColumns.x)?.symbol ?? graphColumns.x,
      });
    return undefined;
  }
  const graphData = pointsFor(shownTable, graphColumns.x, graphColumns.y);
  const graphShown = graphView(plot.graph, graphData, graphColumns, graphAssist);

  // The uncertainty layer (docs/content/uncertainty-brief.md): every cell's uncertainty, worked
  // from the table with its values filled in, so a worked column follows from its inputs whether
  // or not the student has written it yet. One timing alone takes the two presses' reaction time,
  // each ± its spread, added as the worst case: ± 0.1 s.
  const uncertainties = uncertain
    ? tableUncertainties(fillDerived(table), { timing: 2 * ANTICIPATED_EVENT.delaySd })
    : undefined;
  const bars = uncertainties
    ? new Map(
        [...uncertainties].map(([row, u]) => [
          row,
          { dx: u[graphColumns.x] ?? 0, dy: u[graphColumns.y] ?? 0 },
        ]),
      )
    : undefined;
  const gUncertainty = (() => {
    if (!uncertain || graphData.length < 3 || new Set(graphData.map((p) => p.x)).size < 2)
      return undefined;
    const f = fitLine(graphData);
    if (!(f.slope > 0)) return undefined;
    const g = (4 * Math.PI ** 2) / f.slope;
    return {
      slope: f.slopeError,
      g: (g * f.slopeError) / f.slope,
      percent: (100 * f.slopeError) / f.slope,
    };
  })();
  const graphFindings =
    graphData.length >= 2
      ? runRules(GRAPH_RULES, {
          sheet: graphShown.sheet,
          symbols: {
            x: columnFor(graphColumns.x)?.symbol ?? graphColumns.x,
            y: columnFor(graphColumns.y)?.symbol ?? graphColumns.y,
          },
          data: graphData,
          plotted: graphShown.plotted,
          line: graphShown.line,
          triangle: graphShown.triangle,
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
  const graphSignature = JSON.stringify(plot.graph);

  // The analysis (step 8): the slope from the student's triangle and g from their slope.
  const graphUnits = {
    x: columnFor(graphColumns.x)?.unit ?? "",
    y: columnFor(graphColumns.y)?.unit ?? "",
  };
  const forG = plotsTSquaredAgainstL(graphColumns);
  const expected = expectedAnswers(graphShown.triangle, graphColumns, graphUnits, answers);
  const analysisFindings = analysisAssist ? [] : runRules(ANALYSIS_RULES, { answers, expected });
  const answered = (id: "slope" | "g") =>
    analysisAssist
      ? expected[id] !== undefined
      : (answers[id]?.value ?? "") !== "" &&
        !analysisFindings.some((f) => f.column === id && f.severity === "error");
  const analysisSignature = JSON.stringify(answers);

  const finishAnalysing = async () => {
    if (analysisFindings.length && checkedAnalysis !== analysisSignature) {
      setCheckedAnalysis(analysisSignature);
      const out = coach(handle.state, analysisFindings, "step-exit");
      await handle.record(out.events);
      setAdvice(out.advice);
      if (out.advice.length) return;
    }
    await finishStep(analysisFindings);
  };

  const finishPlotting = async () => {
    if (graphFindings.length && checkedGraph !== graphSignature) {
      setCheckedGraph(graphSignature);
      const out = coach(handle.state, graphFindings, "step-exit");
      await handle.record(out.events);
      setAdvice(out.advice);
      if (out.advice.length) return;
    }
    // At Auto the graph was drawn for the student; finishing makes it theirs, so the later
    // steps (and a change of help level) keep it.
    if (graphAssist) await keepDrawnGraph();
    await finishStep(graphFindings, aboutLabsDrawing(graphFindings, graphShown.drawn));
  };

  const keepDrawnGraph = () =>
    plot.run([
      ...(graphShown.drawn.sheet ? [{ type: "set-axes" as const, sheet: graphShown.sheet }] : []),
      ...(graphShown.drawn.plotted
        ? graphShown.plotted.map((point) => ({ type: "plot" as const, point }))
        : []),
      ...(graphShown.drawn.line && graphShown.line
        ? [{ type: "draw-line" as const, line: graphShown.line }]
        : []),
      ...(graphShown.drawn.triangle && graphShown.triangle
        ? [{ type: "draw-triangle" as const, triangle: graphShown.triangle }]
        : []),
    ]);

  const finishTabulating = async () => {
    const signature = JSON.stringify(shownTable.rows) + JSON.stringify(table.columns);
    const findings = tableFindings.filter((f) => f.severity !== "good");
    if (findings.length && checkedTable !== signature) {
      setCheckedTable(signature);
      const out = coach(handle.state, findings, "step-exit");
      await handle.record(out.events);
      setAdvice(out.advice);
      if (out.advice.length) return;
    }
    // At Auto the worked-out cells were filled in for the student; finishing writes them in.
    if (tableAssist) await keepWorkedCells();
    await finishStep(findings);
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

  // The bob hangs still until there is something to time; before the bench is built, the
  // figure describes what is on it.
  const swinging = STEPS.indexOf(state.step) >= STEPS.indexOf("measure");
  const builtYet = state.completed.includes("build");
  const inHand = held ?? (dragging.drag?.moved ? dragging.drag.part : undefined);
  const nextToTouch = levelFor("apparatus") === "auto" ? nextPart(assembly) : undefined;
  // Where things go: the slots of the part in hand, the slot the coach is showing, or at Auto the
  // next part's place, lit before it is even picked up.
  const lit: PendulumSlot[] = inHand
    ? slotsFor(assembly, inHand)
    : demoSlot
      ? [demoSlot]
      : building && nextToTouch
        ? readySlots(assembly, nextToTouch).slice(0, 1)
        : [];
  // A wrong action is marked on the bench at once, where it was made.
  const wrong: PendulumSlot[] = assembly.thread === "clamp-arm" ? ["clamp-arm"] : [];
  // The shelf: picking the apparatus comes before building. An attempt that has built already
  // (or was built before there was a shelf) goes straight to the bench.
  const shelf = shelfState(handle.events);
  const shelfDone =
    shelf.done || Object.keys(assembly).length > 0 || state.completed.includes("build");
  const shelfLit =
    levelFor("apparatus") === "auto" ? PENDULUM_PARTS.find((p) => !shelf.picked.has(p)) : undefined;
  // Skill drills: before the first reading, unless the student has done or skipped them, or is
  // sitting an exam.
  const showDrill =
    state.mode !== "exam" &&
    state.readings.length === 0 &&
    drillDone === false &&
    !handle.events.some((e) => e.kind === "simple-pendulum.drill");
  // Check: what a teacher looks at before the timing starts, each from the bench as built.
  const checks = [
    ["pivot", assembly.thread === "cork"],
    ["length", assembly.thread !== undefined],
    ["angle", amplitudeDeg < 10],
    ["plane", true],
  ] as const;
  // The Labels switch: a letter on each part on the bench, keyed beside it (LabLabels board).
  const letters = Object.fromEntries(
    [...PENDULUM_PARTS, ...(assembly.thread !== undefined ? (["rule"] as const) : [])]
      .filter((p) => p === "rule" || assembly[p] !== undefined)
      .map((p, i) => [p, String.fromCharCode(65 + i)]),
  ) as Partial<Record<PendulumPart | "rule", string>>;

  const aboutTable = (a: Advice) =>
    a.finding.rule.startsWith("table-") ||
    a.finding.rule.startsWith("graph-") ||
    a.finding.rule.startsWith("analysis-");
  /** Findings about the readings as a whole are fixed by measuring more, not in a cell. */
  const needsMeasuring = (a: Advice) =>
    a.finding.rule === "table-too-few-rows" || a.finding.rule === "table-narrow-range";
  const fixLabel = (a: Advice) =>
    needsMeasuring(a)
      ? t("lab.table.backToMeasure")
      : aboutTable(a)
        ? t("lab.table.goToCell")
        : a.finding.rule === "pendulum-thread-on-clamp" || a.finding.rule === "pendulum-wide-swing"
          ? msg(`${a.finding.key}.fix`, { angle: E.amplitudeDeg })
          : t("lab.coach.resetTryAgain");

  /** What each advice card does, run only when its buttons are pressed. */
  const fixFor = (a: Advice): { run: () => void; show?: () => void } =>
    needsMeasuring(a)
      ? {
          run: () => {
            setAdvice([]);
            void handle.dispatch({ type: "go-to-step", step: "measure" });
          },
        }
      : aboutTable(a)
        ? {
            run: () => {
              const f = a.finding;
              const target = f.rule.startsWith("graph-")
                ? 'svg[role="application"]'
                : f.rule.startsWith("analysis-")
                  ? `[data-answer="${f.column}-${f.rule === "analysis-unit" ? "unit" : "value"}"]`
                  : f.rows?.[0] && f.column
                    ? `[data-cell="${f.rows[0]}:${f.column}"]`
                    : f.column
                      ? `th[data-column="${f.column}"] button`
                      : `[data-cell^="${f.rows?.[0] ?? "-"}:"]`;
              document.querySelector<HTMLElement>(target)?.focus();
            },
          }
        : a.finding.rule === "pendulum-thread-on-clamp"
          ? {
              run: () => void takeOff("thread"),
              show: () => {
                setDemoSlot("cork");
                void handle.record([
                  {
                    kind: "coach.hint",
                    data: {
                      hint: a.finding.key,
                      rule: a.finding.rule,
                      skill: a.finding.skill,
                      level: "demonstrate",
                    },
                  },
                ]);
              },
            }
          : a.finding.rule === "pendulum-wide-swing"
            ? {
                // Pull it aside less far and time again: the spoilt reading goes.
                run: () => {
                  setPulledDeg(E.amplitudeDeg);
                  void tryAgain();
                },
                show: () => void showMe(a),
              }
            : {
                run: () => void tryAgain(),
                show: () => void showMe(a),
              };

  /** What "Fix it for me" does: the right action, done for the student, then on to the next. */
  const fixItForMe = async (a: Advice) => {
    if (a.finding.rule === "pendulum-thread-on-clamp") {
      await takeOff("thread");
      await place("thread", "cork");
      await place("bob", "thread-end");
      setBuildStatus(t("lab.coach.fixedThread"));
      return;
    }
    // A timing: the coach times the swings properly, from the bench's own period, and the reading
    // replaces the spoilt one.
    const last = state.readings.at(-1);
    if (last && timing?.stoppedAt !== undefined)
      await handle.dispatch({ type: "delete-reading", id: last.id });
    // A wide swing is fixed too: the coach pulls the bob aside the lab's few degrees.
    const fixedPeriod =
      a.finding.rule === "pendulum-wide-swing" ? benchPeriod(g, length, E.amplitudeDeg) : period;
    if (a.finding.rule === "pendulum-wide-swing") setPulledDeg(E.amplitudeDeg);
    const r = E.stopwatch.resolution;
    const tt = Number(
      (Math.round((E.swings * fixedPeriod) / r) * r).toFixed(decimalsForResolution(r)),
    );
    await handle.dispatch({
      type: "record-reading",
      id: globalThis.crypto.randomUUID(),
      data: { t: tt, count: E.swings, countedFromOne: false, l: length },
    });
    setTiming(undefined);
    setAdvice([]);
    setDemoFrom(undefined);
    clock.reset();
    speak(
      t("lab.coach.fixedTiming", {
        swings: E.swings,
        length: length.toFixed(3),
        t: tt.toFixed(decimalsForResolution(r)),
      }),
      "status",
    );
  };
  const canFix = (a: Advice) => offersFix(tries, a.finding.rule, !aboutTable(a));

  const adviceCards = advice.map((a) => {
    return (
      <div
        key={a.finding.rule}
        role="status"
        className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
      >
        <span className="flex items-center gap-2 font-semibold text-warn">
          <TriangleAlertIcon className="size-4" aria-hidden />
          {msg(`${a.finding.key}.title`, { ...a.finding.params, row: rowOf(a.finding) })}
        </span>
        <span className="text-foreground">
          {msg(`${a.finding.key}.detail`, { ...a.finding.params, row: rowOf(a.finding) })}
        </span>
        {(a.level === "demonstrate" || demoSlot) && hasMessage(`${a.finding.key}.demonstrate`) && (
          <span className="text-soft">{msg(`${a.finding.key}.demonstrate`)}</span>
        )}
        {canFix(a) && <span className="text-sm text-danger">{t("lab.coach.secondTry")}</span>}
        <div className="flex flex-wrap gap-2">
          <Button
            className="bg-foreground text-background hover:bg-soft"
            onClick={() => fixFor(a).run()}
          >
            {fixLabel(a)}
          </Button>
          {!aboutTable(a) && (
            <Button variant="outline" onClick={() => fixFor(a).show?.()}>
              {t("lab.coach.showMe")}
            </Button>
          )}
          {canFix(a) && (
            <Button onClick={() => void fixItForMe(a)}>{t("lab.coach.fixForMe")}</Button>
          )}
        </div>
      </div>
    );
  });

  return (
    <TooltipProvider>
      <LabFrame
        benchLabels={loadBenchLabels}
        lesson={PENDULUM_LESSON}
        lessonParams={LESSON_PARAMS}
        live={liveReadings(PENDULUM_LIVE, state.readings)}
        liveSetting={length * 100}
        experimentId={E.id}
        handle={handle}
        audio={audio}
        uncertain={uncertain}
        setUncertain={setUncertain}
        advice={advice}
        rowOf={rowOf}
        spokenStep={spokenStep}
        playback={playback}
        snapshot={() => void takeSnapshot()}
        snapshotsTaken={snapshotsTaken}
        {...(state.mode === "exam" ? {} : { onWhatIf: openWhatIf })}
        stepOpen={stepOpen}
        review={review}
        countAlong
        overlay={
          <>
            <CountAlong
              clock={clock}
              runningSince={runningSince}
              period={period}
              countAloud={countAloud}
              playSound={playSound}
            />
            {whatIf.used && (
              <PendulumWhatIf
                open={whatIf.open}
                onOpenChange={(open: boolean) => setWhatIf({ open, used: true })}
                benchLength={length}
                onOpenBench={(chosen: PendulumScenario) =>
                  void startWhatIf(E.id, whatIfStart(chosen)).then(() => window.location.reload())
                }
              />
            )}
          </>
        }
        banner={
          whatIfRun &&
          scenario && (
            <div
              role="status"
              className="relative z-10 flex flex-wrap items-center gap-3 border-b border-border bg-surface px-5 py-3 text-sm"
            >
              <span>
                {t("lab.whatIf.bar", {
                  scenario: `${t(`lab.whatIf.place.${scenario.place}` as MessageKey)}, ${scenario.length.toFixed(2)} m, ${String(scenario.amplitudeDeg)}°`,
                })}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void backToPractice(E.id).then(() => window.location.reload())}
              >
                {t("lab.whatIf.back")}
              </Button>
            </div>
          )
        }
        main={
          state.step === "analyse" ? (
            <section
              data-tour="analyse"
              className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6"
            >
              <AnalysePanel
                triangle={graphShown.triangle}
                sheet={graphShown.sheet}
                symbols={{
                  x: columnFor(graphColumns.x)?.symbol ?? graphColumns.x,
                  y: columnFor(graphColumns.y)?.symbol ?? graphColumns.y,
                }}
                units={graphUnits}
                forG={forG}
                answers={answers}
                expected={expected}
                findings={analysisFindings}
                assist={analysisAssist}
                marks={analysisMarks && !analysisAssist}
                onWrite={(id, answer) => {
                  const e = writeAnswer(answers, id, answer);
                  if (e) void handle.record([e]);
                }}
                onBackToPlot={() => void handle.dispatch({ type: "go-to-step", step: "plot" })}
                uncertainty={gUncertainty}
                below={
                  advice.length > 0 ? (
                    <div className="flex flex-col gap-3">{adviceCards}</div>
                  ) : null
                }
              />
            </section>
          ) : state.step === "plot" ? (
            <section
              data-tour="graph"
              className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6"
            >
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
                  advice.length > 0 ? (
                    <div className="flex flex-col gap-3">{adviceCards}</div>
                  ) : null
                }
              />
            </section>
          ) : state.step === "tabulate" ? (
            <section
              data-tour="table"
              className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6"
            >
              <TableBuilder
                table={table}
                shown={shownTable}
                assist={tableAssist}
                marks={tableMarks}
                flags={tableFlags}
                spec={{
                  standard: PENDULUM_STANDARD_TABLE,
                  templates: PENDULUM_TEMPLATES,
                  defaultTemplate: "two-repeats",
                  instruments: PENDULUM_INSTRUMENTS,
                  defaultKind: "time",
                  rowsNeeded: new Set(readings.map((r) => r.l)).size,
                  readingsSummary: readings.length ? byLength(readings) : undefined,
                }}
                onRun={results.run}
                onFillReadings={tableAssist ? fillReadings : undefined}
                onCommit={tableCommitted}
                uncertainties={uncertainties}
                below={
                  advice.length > 0 ? (
                    <div className="flex flex-col gap-3 px-3 pb-3">{adviceCards}</div>
                  ) : null
                }
              />
            </section>
          ) : state.step === "measure" && showDrill ? (
            <section
              data-tour="drill"
              className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto bg-background p-4 md:p-6"
            >
              <SkillDrill
                onDone={() => {
                  markDrillDone();
                  void handle.record([{ kind: "simple-pendulum.drill", data: { done: true } }]);
                }}
              />
            </section>
          ) : state.step === "build" && !shelfDone ? (
            <section
              data-tour="shelf"
              className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto bg-background p-4 md:p-6"
            >
              <ApparatusShelf
                picked={shelf.picked}
                wrong={shelf.wrong}
                lit={shelfLit}
                onPick={(item) =>
                  void handle.record([{ kind: "simple-pendulum.shelf", data: { pick: item } }])
                }
              />
            </section>
          ) : state.step === "question" ? (
            <section
              data-tour="meet"
              className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6"
            >
              <MeetApparatus whatParams={WHAT_PARAMS} onDone={() => void finishStep()} />
            </section>
          ) : (
            /* Bench */
            <section
              aria-label={t("experiments.simple-pendulum.figureTitle")}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-4 bg-background p-4 md:overflow-y-auto md:p-6",
                // Building on a wide screen, the tray stands beside the figure, so the
                // apparatus is drawn as tall as the screen allows.
                building && "lg:flex-row lg:gap-8 lg:pt-16",
              )}
            >
              <div className="absolute top-5 left-6 hidden flex-col gap-0.5 md:flex">
                <span className="text-sm text-muted-foreground">
                  {t("experiments.simple-pendulum.figure")}
                </span>
                <span className="font-semibold">
                  {t("experiments.simple-pendulum.figureTitle")}
                </span>
              </div>
              {labels && Object.keys(letters).length > 0 && (
                <figure
                  aria-label={t("experiments.simple-pendulum.labels.key")}
                  className={cn(
                    "order-last flex flex-col gap-1.5 self-stretch border border-border bg-surface px-3.5 py-3 text-sm",
                    // Beside the figure while measuring; in the flow while building, so it never
                    // covers the parts tray.
                    !building &&
                      "md:absolute md:top-5 md:right-6 md:order-none md:max-w-60 md:self-auto",
                  )}
                >
                  <figcaption className="font-semibold">
                    {t("experiments.simple-pendulum.labels.key")}
                  </figcaption>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                    {Object.entries(letters).map(([part, letter]) => (
                      <div key={part} className="contents">
                        <dt className="font-mono font-semibold">{letter}</dt>
                        <dd>{t(`experiments.simple-pendulum.parts.${part}.name` as MessageKey)}</dd>
                      </div>
                    ))}
                  </dl>
                </figure>
              )}
              {/* The coach on the bench (LabCoach board): a wrong action is marked at once, with
                  the reason beside the apparatus, not at the foot of the panel. */}
              {advice.length > 0 && state.step === "measure" && (
                <div
                  data-bench-coach
                  className="z-20 flex w-full flex-col gap-3 md:absolute md:right-6 md:bottom-24 md:max-w-sm"
                >
                  {adviceCards}
                </div>
              )}
              <Clocked clock={clock}>
                {(time) => (
                  <BenchStage
                    camera={{
                      experimentId: E.id,
                      step: state.step,
                      frame: PENDULUM_FRAMES[state.step],
                    }}
                    box={benchBox}
                    bench={{
                      angle: swinging ? bobAngle(time, period, amplitudeDeg) : 0,
                      stopwatchSeconds: shownTimeAt(time),
                      length,
                      // Before building, the bench shows the set-up the student will make.
                      assembly:
                        STEPS.indexOf(state.step) < STEPS.indexOf("build")
                          ? CORRECT_ASSEMBLY
                          : assembly,
                      lit,
                      markLabel: markLabelAt(time),
                      wrong,
                      ...(labels ? { letters } : {}),
                      label: builtYet
                        ? t("experiments.simple-pendulum.figureAlt")
                        : benchDescription(assembly),
                    }}
                    slots={held ? slotsFor(assembly, held) : []}
                    held={held}
                    onPlace={(slot) => held && void place(held, slot)}
                    magnifier={lens}
                    onMagnifier={setLens}
                    target={building && !builtYet && coachIsOn(state)}
                    reserve={230}
                  />
                )}
              </Clocked>
              {lens && (
                <p className="sr-only" role="status">
                  {t("lab.magnifier.on")}
                </p>
              )}
              {building ? (
                <PartsTray
                  assembly={assembly}
                  held={held}
                  lit={nextToTouch}
                  locked={false}
                  status={buildStatus}
                  whatParams={WHAT_PARAMS}
                  onPick={(part) => {
                    if (!dragging.takeSuppressedClick()) pick(part);
                  }}
                  onPointerDown={dragging.start}
                  onRemove={(part) => void takeOff(part)}
                  notice={
                    advice.length > 0 ? (
                      <div data-bench-coach className="flex flex-col gap-3">
                        {adviceCards}
                      </div>
                    ) : undefined
                  }
                />
              ) : (
                <div
                  data-tour="readout"
                  className="relative z-10 flex flex-col gap-3 self-stretch border border-border bg-surface px-4 py-3 md:absolute md:bottom-5 md:left-6 md:w-[400px] md:self-auto"
                >
                  <div className="flex items-end gap-6">
                    <div className="flex flex-col">
                      <span className="hidden text-xs text-muted-foreground md:block">
                        {t("lab.readout.stopwatch", { leastCount: E.stopwatch.resolution })}
                      </span>
                      <span
                        className="font-mono text-[34px] leading-tight font-medium"
                        aria-live="off"
                      >
                        <Clocked clock={clock}>{(time) => shownTimeAt(time).toFixed(2)}</Clocked>{" "}
                        <span className="text-base text-muted-foreground">s</span>
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="hidden text-xs text-muted-foreground md:block">
                        {t("lab.readout.count")}
                      </span>
                      <span className="font-mono text-[34px] leading-tight font-medium">
                        {timing?.counts.length ?? 0}{" "}
                        <span className="text-base text-muted-foreground">
                          {t("lab.readout.of", { target: E.swings })}
                        </span>
                      </span>
                    </div>
                  </div>
                  {state.step === "measure" && (
                    <div data-tour="length" className="flex flex-col gap-3">
                      <PreciseControl
                        label={t("lab.readout.lengthCm")}
                        value={Number((length * 100).toFixed(1))}
                        unit="cm"
                        min={LENGTHS.min * 100}
                        max={LENGTHS.max * 100}
                        leastCount={LENGTHS.leastCount * 100}
                        fine={LENGTHS.leastCount * 100}
                        coarse={1}
                        disabled={running}
                        onChange={(cm) => {
                          const e = setLength(length, cm / 100);
                          if (e) void handle.record([e]);
                        }}
                      />
                      {!scenario && (
                        <PreciseControl
                          label={t("lab.readout.pullAside")}
                          value={pulledDeg}
                          unit="°"
                          min={2}
                          max={30}
                          leastCount={1}
                          fine={1}
                          coarse={5}
                          disabled={running}
                          onChange={setPulledDeg}
                        />
                      )}
                    </div>
                  )}
                  {state.step === "measure" && (
                    <div data-tour="timing" className="flex flex-wrap gap-2">
                      <Button onClick={() => void (running ? stop() : start())}>
                        {running ? t("lab.readout.stop") : t("lab.readout.start")}
                      </Button>
                      <Button variant="outline" disabled={!running} onClick={countPass}>
                        {t("lab.readout.countPass")}
                      </Button>
                    </div>
                  )}
                </div>
              )}
              <DragGhost drag={dragging.drag} />
              <div
                className={cn(
                  "absolute right-6 bottom-5 hidden text-right font-mono text-sm text-soft md:block",
                  building && "md:hidden",
                )}
              >
                <Sym id="l" g={g} /> = {length.toFixed(3)} m · <Sym id="θ" g={g} /> ≈ {amplitudeDeg}
                °
              </div>
            </section>
          )
        }
        instructions={
          <>
            {state.step === "build" && !shelfDone ? (
              <>
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-2xl leading-tight font-bold">
                    {t("experiments.simple-pendulum.shelf.bench")}
                  </h2>
                  <span className="font-mono text-sm text-muted-foreground">
                    {t("experiments.simple-pendulum.shelf.count", {
                      n: shelf.picked.size,
                      total: PENDULUM_PARTS.length,
                    })}
                  </span>
                </div>
                <div className="h-1 bg-border" aria-hidden>
                  <div
                    className="h-1 bg-primary"
                    style={{ width: `${(100 * shelf.picked.size) / PENDULUM_PARTS.length}%` }}
                  />
                </div>
                {shelf.wrong && (
                  <div
                    role="status"
                    className="flex flex-col gap-1.5 border border-danger bg-warn-wash p-3.5"
                  >
                    <span className="font-semibold">
                      {t("experiments.simple-pendulum.shelf.back", {
                        name: shelfName(shelf.wrong),
                      })}
                    </span>
                    <span>{t(`experiments.simple-pendulum.shelf.${shelf.wrong}.why`)}</span>
                  </div>
                )}
                {shelfLit && !shelf.wrong && (
                  <p className="text-soft">
                    {t("experiments.simple-pendulum.shelf.next", {
                      name: shelfName(shelfLit).toLowerCase(),
                    })}
                  </p>
                )}
                <ul className="flex flex-col gap-1.5">
                  {PENDULUM_PARTS.filter((p) => shelf.picked.has(p)).map((p) => (
                    <li key={p} className="border border-border bg-background px-3 py-2 text-sm">
                      <span className="font-semibold">{shelfName(p)}</span>
                      <span className="block text-soft">
                        {t(
                          `experiments.simple-pendulum.parts.${p}.what` as MessageKey,
                          WHAT_PARAMS,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="self-start"
                  disabled={!shelf.all}
                  onClick={() =>
                    void handle.record([{ kind: "simple-pendulum.shelf", data: { done: true } }])
                  }
                >
                  {t("experiments.simple-pendulum.shelf.continue")}
                </Button>
              </>
            ) : state.step === "build" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.build.title")}
                </h2>
                <p className="text-soft">{t("experiments.simple-pendulum.build.why")}</p>
                <div className="flex flex-col gap-2">
                  {PENDULUM_PARTS.map((part, i) => (
                    <CheckItem
                      key={part}
                      n={i + 1}
                      state={
                        assembly[part] !== undefined
                          ? "done"
                          : part === nextPart(assembly)
                            ? "current"
                            : "todo"
                      }
                    >
                      {t(`experiments.simple-pendulum.build.${part}` as MessageKey)}
                    </CheckItem>
                  ))}
                </div>
                {advice.length > 0 && (
                  <p className="text-sm text-soft">{t("lab.coach.seeBench")}</p>
                )}
                {levelFor("apparatus") === "on-my-own" &&
                  coachIsOn(state) &&
                  assembled(assembly) && (
                    <Button
                      variant="link"
                      className="self-start px-0"
                      onClick={() => void consult(runRules(ASSEMBLY_RULES, { assembly }), "asked")}
                    >
                      {t("lab.coach.ask")}
                    </Button>
                  )}
                <p className="text-xs text-muted-foreground">{t("lab.build.keys")}</p>
                {building && (
                  <Button
                    data-finish-building
                    className="self-start"
                    disabled={!assembled(assembly)}
                    onClick={() => void finishBuilding()}
                  >
                    {checkedBuild === JSON.stringify(assembly) && advice.length
                      ? t("lab.steps.carryOn")
                      : t("lab.steps.finishBuilding")}
                  </Button>
                )}
                {!building && next && (
                  <Button className="self-start" onClick={() => void goOn()}>
                    {t("lab.steps.continue", { step: stepName(next) })}
                  </Button>
                )}
              </>
            ) : state.step === "analyse" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.analyse.title")}
                </h2>
                <p className="text-soft">{t("experiments.simple-pendulum.analyse.why")}</p>
                <div className="flex flex-col gap-2">
                  {(["slope", "g"] as const).map((key, i) => (
                    <CheckItem
                      key={key}
                      n={i + 1}
                      state={
                        answered(key)
                          ? "done"
                          : key === "slope" || answered("slope")
                            ? "current"
                            : "todo"
                      }
                    >
                      {t(`experiments.simple-pendulum.analyse.${key}` as MessageKey)}
                    </CheckItem>
                  ))}
                </div>
                {levelFor("analysis") !== "auto" && coachIsOn(state) && (
                  <Button
                    variant="link"
                    className="self-start px-0"
                    onClick={() => void consult(analysisFindings, "asked")}
                  >
                    {t("lab.analyse.check")}
                  </Button>
                )}
                {!state.completed.includes("analyse") && (
                  <Button
                    data-finish-analysing
                    className="self-start"
                    onClick={() => void finishAnalysing()}
                  >
                    {checkedAnalysis === analysisSignature && advice.length
                      ? t("lab.steps.carryOn")
                      : t("lab.steps.finishAnalysing")}
                  </Button>
                )}
                {state.completed.includes("analyse") && next && (
                  <Button className="self-start" onClick={() => void goOn()}>
                    {t("lab.steps.continue", { step: stepName(next) })}
                  </Button>
                )}
              </>
            ) : state.step === "plot" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.plot.title")}
                </h2>
                <p className="text-soft">{t("experiments.simple-pendulum.plot.why")}</p>
                <div className="flex flex-col gap-2">
                  {(
                    [
                      ["scale", partFindings.scale.length === 0 && graphData.length >= 2],
                      [
                        "points",
                        graphShown.plotted.length >= graphData.length &&
                          graphData.length > 0 &&
                          partFindings.points.length === 0,
                      ],
                      ["line", graphShown.line !== undefined && partFindings.line.length === 0],
                      [
                        "triangle",
                        graphShown.triangle !== undefined && partFindings.triangle.length === 0,
                      ],
                    ] as const
                  ).map(([key, done], i, all) => (
                    <CheckItem
                      key={key}
                      n={i + 1}
                      state={
                        done ? "done" : all.findIndex(([, d]) => !d) === i ? "current" : "todo"
                      }
                    >
                      {t(`experiments.simple-pendulum.plot.${key}` as MessageKey)}
                    </CheckItem>
                  ))}
                </div>
                {levelFor("graph") !== "auto" && coachIsOn(state) && (
                  <Button
                    variant="link"
                    className="self-start px-0"
                    onClick={() => void consult(graphFindings, "asked")}
                  >
                    {t("lab.graph.check")}
                  </Button>
                )}
                {!state.completed.includes("plot") && (
                  <Button
                    data-finish-plotting
                    className="self-start"
                    onClick={() => void finishPlotting()}
                  >
                    {checkedGraph === graphSignature && advice.length
                      ? t("lab.steps.carryOn")
                      : t("lab.steps.finishPlotting")}
                  </Button>
                )}
                {state.completed.includes("plot") && next && (
                  <Button className="self-start" onClick={() => void goOn()}>
                    {t("lab.steps.continue", { step: stepName(next) })}
                  </Button>
                )}
              </>
            ) : state.step === "tabulate" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.tabulate.title")}
                </h2>
                <p className="text-soft">{t("experiments.simple-pendulum.tabulate.why")}</p>
                <div className="flex flex-col gap-2">
                  {(
                    [
                      ["layout", table.layout !== undefined],
                      ["readings", parseTable(toTableView(shownTable)).completeRows.length >= 5],
                      [
                        "derived",
                        table.layout !== undefined &&
                          !tableFindings.some((f) => f.rule === "table-derived-arithmetic") &&
                          shownTable.rows.some((r) =>
                            table.columns.some(
                              (c) => c.role === "derived" && (r.cells[c.id] ?? "") !== "",
                            ),
                          ),
                      ],
                      [
                        "check",
                        table.layout !== undefined &&
                          !tableFindings.some((f) => f.rule === "table-heading-unit"),
                      ],
                    ] as const
                  ).map(([key, done], i, all) => (
                    <CheckItem
                      key={key}
                      n={i + 1}
                      state={
                        done ? "done" : all.findIndex(([, d]) => !d) === i ? "current" : "todo"
                      }
                    >
                      {t(`experiments.simple-pendulum.tabulate.${key}` as MessageKey)}
                    </CheckItem>
                  ))}
                </div>
                {levelFor("tabulation") !== "auto" && coachIsOn(state) && table.layout && (
                  <Button
                    variant="link"
                    className="self-start px-0"
                    onClick={() => {
                      const found = tableFindings.filter((f) => f.severity !== "good");
                      void consult(found, "asked");
                    }}
                  >
                    {t("lab.table.check")}
                  </Button>
                )}
                {!state.completed.includes("tabulate") && table.layout && (
                  <Button
                    data-finish-tabulating
                    className="self-start"
                    onClick={() => void finishTabulating()}
                  >
                    {checkedTable &&
                    checkedTable ===
                      JSON.stringify(shownTable.rows) + JSON.stringify(table.columns) &&
                    advice.length
                      ? t("lab.steps.carryOn")
                      : t("lab.steps.finishTabulating")}
                  </Button>
                )}
                {state.completed.includes("tabulate") && next && (
                  <Button className="self-start" onClick={() => void goOn()}>
                    {t("lab.steps.continue", { step: stepName(next) })}
                  </Button>
                )}
              </>
            ) : state.step === "question" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.question.title")}
                </h2>
                <p className="text-soft">
                  {t("experiments.simple-pendulum.question.text", {
                    swings: E.swings,
                    min: LENGTHS.min.toFixed(1),
                    max: LENGTHS.max.toFixed(1),
                  })}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("experiments.simple-pendulum.meet.both")}
                </p>
                {next && (
                  <Button className="self-start" onClick={() => void finishStep()}>
                    {t("lab.steps.continue", { step: stepName(next) })}
                  </Button>
                )}
              </>
            ) : state.step === "predict" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.predict.title")}
                </h2>
                <p className="text-soft">{t("experiments.simple-pendulum.predict.text")}</p>
                <div
                  data-tour="predict"
                  className="flex flex-col gap-2"
                  role="group"
                  aria-label={t("experiments.simple-pendulum.predict.title")}
                >
                  {(["longer", "shorter", "same"] as const).map((c) => (
                    <Button
                      key={c}
                      variant={prediction === c ? "default" : "outline"}
                      aria-pressed={prediction === c}
                      onClick={() =>
                        void handle.record([
                          { kind: "simple-pendulum.predict", data: { choice: c } },
                        ])
                      }
                    >
                      {t(`experiments.simple-pendulum.predict.${c}`)}
                    </Button>
                  ))}
                </div>
                {prediction && (
                  <p className="text-muted-foreground">
                    {t("experiments.simple-pendulum.predict.saved", {
                      choice: t(`experiments.simple-pendulum.predict.${prediction}`),
                    })}
                  </p>
                )}
                {next && (
                  <Button
                    className="self-start"
                    disabled={!prediction}
                    onClick={() => void finishStep()}
                  >
                    {t("lab.steps.continue", { step: stepName(next) })}
                  </Button>
                )}
              </>
            ) : state.step === "check" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.check.title")}
                </h2>
                <p className="text-soft">{t("experiments.simple-pendulum.check.why")}</p>
                <div data-tour="checks" className="flex flex-col gap-2">
                  {checks.map(([key, ok], i) => (
                    <CheckItem key={key} n={i + 1} state={ok ? "done" : "current"}>
                      {t(`experiments.simple-pendulum.check.${key}`)}
                    </CheckItem>
                  ))}
                </div>
                {checks.every(([, ok]) => ok) ? (
                  <>
                    <p className="text-sm text-soft">
                      {t("experiments.simple-pendulum.check.allGood")}
                    </p>
                    {next && (
                      <Button className="self-start" onClick={() => void finishStep()}>
                        {t("lab.steps.continue", { step: stepName(next) })}
                      </Button>
                    )}
                  </>
                ) : (
                  // The coach says what is wrong; it never stops the student going on.
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => void handle.dispatch({ type: "go-to-step", step: "build" })}
                    >
                      {t("experiments.simple-pendulum.check.fix")}
                    </Button>
                    {next && (
                      <Button variant="outline" onClick={() => void finishStep()}>
                        {t("lab.steps.carryOn")}
                      </Button>
                    )}
                  </div>
                )}
              </>
            ) : state.step === "measure" ? (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {t("experiments.simple-pendulum.measure.title", { swings: E.swings })}
                </h2>
                <p className="text-soft">{t("experiments.simple-pendulum.measure.why")}</p>
                <div className="flex flex-col gap-2">
                  <CheckItem n={1} state={subStep(1)}>
                    {t("experiments.simple-pendulum.measure.pullAside")}
                  </CheckItem>
                  <CheckItem n={2} state={subStep(2)}>
                    <Rich text={t("experiments.simple-pendulum.measure.start")} />
                  </CheckItem>
                  <CheckItem n={3} state={subStep(3)}>
                    {t("experiments.simple-pendulum.measure.stop", { swings: E.swings })}
                  </CheckItem>
                  <CheckItem n={4} state={subStep(4)}>
                    {t("experiments.simple-pendulum.measure.record")}
                  </CheckItem>
                </div>
                {guideOn && (
                  <div
                    role="status"
                    data-next-reading
                    className="flex flex-col gap-1 border border-primary bg-accent-wash p-3.5"
                  >
                    <span className="font-semibold">
                      {!plan
                        ? t("experiments.simple-pendulum.measure.next.done")
                        : same(plan.length, length)
                          ? t("experiments.simple-pendulum.measure.next.time", {
                              length: plan.length.toFixed(3),
                              n: plan.timing,
                              of: READING_PLAN.timings,
                            })
                          : t("experiments.simple-pendulum.measure.next.set", {
                              length: plan.length.toFixed(3),
                            })}
                    </span>
                    <span className="text-soft">
                      {!plan
                        ? t("experiments.simple-pendulum.measure.next.doneWhy")
                        : same(plan.length, length)
                          ? t("experiments.simple-pendulum.measure.next.timeHow")
                          : t("experiments.simple-pendulum.measure.next.setHow", {
                              cm: (plan.length * 100).toFixed(1),
                            })}
                    </span>
                  </div>
                )}
                {coachIsOn(state) && allAtOneLength(readings) && plan && (
                  <div
                    role="status"
                    className="flex flex-col gap-1 border border-warn bg-warn-wash p-3.5"
                  >
                    <span className="font-semibold text-warn">
                      {t("experiments.simple-pendulum.measure.oneLength.title", {
                        length: readings[0]!.l.toFixed(3),
                      })}
                    </span>
                    <span>{t("experiments.simple-pendulum.measure.oneLength.detail")}</span>
                  </div>
                )}
                {!guideOn && (
                  <p className="text-sm text-soft">
                    {t("experiments.simple-pendulum.measure.lengths")}
                  </p>
                )}
                {advice.length > 0 && (
                  <p className="text-sm text-soft">{t("lab.coach.seeBench")}</p>
                )}
                {levelFor("measurement") === "on-my-own" &&
                  coachIsOn(state) &&
                  timing?.stoppedAt !== undefined && (
                    <Button
                      variant="link"
                      className="self-start px-0"
                      onClick={() => void consult(findingsFor(timing), "asked")}
                    >
                      {t("lab.coach.ask")}
                    </Button>
                  )}
                {state.readings.length > 0 && (
                  <>
                    <p className="sr-only">
                      {t("lab.readout.readings", { list: byLength(readings) })}
                    </p>
                    <ReadingsTable readings={readings} timings={READING_PLAN.timings} />
                  </>
                )}
                <p className="text-xs text-muted-foreground">{t("lab.readout.keys")}</p>
                {state.readings.length > 0 && !running && (
                  <Button className="self-start" onClick={() => void finishStep(openTimings)}>
                    {t("lab.steps.finishMeasuring")}
                  </Button>
                )}
              </>
            ) : (
              <>
                <h2 className="font-display text-2xl leading-tight font-bold">
                  {stepName(state.step)}
                </h2>
                <p className="text-soft">
                  {state.step === "conclude" ? t("report.concludeHint") : t("report.openHint")}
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
                {next && !state.completed.includes(state.step) && (
                  <Button className="self-start" onClick={() => void finishStep()}>
                    {t("lab.steps.continue", { step: stepName(next) })}
                  </Button>
                )}
              </>
            )}
          </>
        }
        explanation={
          <>
            <h2 className="font-display text-2xl leading-tight font-bold">
              {t("experiments.simple-pendulum.explanation.title")}
            </h2>
            <p className="text-soft">{t("experiments.simple-pendulum.explanation.body")}</p>
            <FormulaBox
              card={PENDULUM_FORMULAS.find((f) => f.id === "period")!}
              g={g}
              legend={{
                T: t("experiments.simple-pendulum.explanation.T"),
                l: t("experiments.simple-pendulum.explanation.l"),
                g: t("experiments.simple-pendulum.explanation.g"),
              }}
            />
            <p className="text-soft">{t("experiments.simple-pendulum.explanation.graph")}</p>
            <FormulaBox card={PENDULUM_FORMULAS.find((f) => f.id === "graph")!} g={g} />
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
            <h2 className="font-display text-2xl leading-tight font-bold">
              {t("experiments.simple-pendulum.tips.title")}
            </h2>
            <ul className="flex list-disc flex-col gap-2 pl-4.5">
              {(["angle", "mark", "cork", "repeat", "plane"] as const).map((k) => (
                <li key={k}>{t(`experiments.simple-pendulum.tips.${k}`)}</li>
              ))}
            </ul>
          </>
        }
      />
    </TooltipProvider>
  );
}

/**
 * The count-along: a beat and the count at each pass in the counting direction, and the bob's
 * swish at every pass through the mark, while the stopwatch runs. It follows the bench clock
 * itself, so the rest of the lab is not drawn again at every frame.
 */
function CountAlong({
  clock,
  runningSince,
  period,
  countAloud,
  playSound,
}: {
  clock: BenchClock;
  runningSince: number | undefined;
  period: number;
  countAloud: (text: string) => void;
  playSound: (name: "swish") => void;
}) {
  const time = useClockTime(clock);
  const counted = useRef({ count: 0, half: 0 });
  useEffect(() => {
    counted.current = { count: 0, half: 0 };
  }, [runningSince]);
  useEffect(() => {
    if (runningSince === undefined) return;
    const first = passTimes(runningSince + period / 4, 1, period)[0]!;
    const n = time >= first ? Math.floor((time - first) / period) + 1 : 0;
    if (n > counted.current.count) {
      counted.current.count = n;
      countAloud(n === E.swings ? t("lab.audio.lastCount", { n }) : String(n));
    }
    const half = Math.floor((time - runningSince) / (period / 2));
    if (half > counted.current.half) {
      counted.current.half = half;
      playSound("swish");
    }
  }, [time, runningSince, period, countAloud, playSound]);
  return null;
}
