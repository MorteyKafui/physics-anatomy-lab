"use client";

import { LogoLoader } from "@pa/ui";
import { formatQuantity, readingUncertainty, runRules, type Finding } from "@pa/analysis";
import { coachIsOn, replay, STEPS } from "@pa/engine";
import {
  asMixturesReading,
  envOf,
  correctMixturesBench,
  cylinderAtAngle,
  cylinderRead,
  decideMixtures,
  hasStopped,
  methodOfMixtures,
  MIXTURES_ANALYSIS_RULES,
  MIXTURES_GRAPH_RULES,
  MIXTURES_INSTRUMENTS,
  MIXTURES_PLOT,
  MIXTURES_PROCEDURE_RULES,
  MIXTURES_ROWS,
  MIXTURES_STANDARD_TABLE,
  MIXTURES_TEMPLATES,
  MIXTURES_THERMOMETER,
  mixturesAt,
  type MixturesBench,
  type MixturesCommand,
  mixturesExpected,
  mixturesGuide,
  mixturesPeak,
  mixturesProjection,
  type MixturesReading,
  mixturesReadingData,
  mixturesReadingsIntoTable,
  plotsVAgainstInverseT,
  readThermometer,
  recordedTemperature,
  slopeOf,
  mixturesReach,
} from "@pa/experiments";
import { liveReadings } from "@pa/experiments/live-tiles";
import { WATER_LIVE } from "@pa/experiments/live-tiles-water";
import { t, type MessageKey } from "@pa/i18n";
// The mixtures copy is kept apart from the shared messages; this lab registers it.
import "@pa/i18n/method-of-mixtures";
import { createRng, MEASURING_CYLINDER, parallaxShift } from "@pa/instruments";
import { Button } from "@pa/ui/components/button";
import { useMemo, useState } from "react";

import { Stage } from "../stage";
import { useGraph } from "../graph-sheet";
import {
  Explanation,
  GuideTitle,
  NextNote,
  OpenDesk,
  ReportGuide,
  ShelfGuide,
  Tips,
} from "../guide-parts";
import { labWork, LineUncertainty, WorkDesk, WorkGuide } from "../lab-work";
import { lazyPanel } from "../lazy-panels";
import { EYE, EyeChoice, Toggle, type Eye } from "../mixtures/controls";
import { traceSeconds } from "../mixtures/trace";
import {
  lettersFor,
  MIXTURES_APPARATUS,
  mixturesShelfState,
  partName,
  SHELF_EVENT,
} from "../mixtures/shelf-state";
import { LabFrame, spokenStepFor } from "../lab-frame";
import { benchOnScreen } from "../lab-steps";
import { CheckItem } from "../parts";
import { useEventClock } from "../use-event-clock";
import { levelsOf, useLab, useLaterWords, useNow } from "../use-lab";
import { useMarkingRules } from "../use-marking-rules";
import { introductionOf } from "../introduction/use-introduction";

/** Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): loaded after the bench. */
const loadIntroduction = introductionOf(
  "method-of-mixtures",
  () => import("../introduction/method-of-mixtures"),
);
const loadNotes = () => import("../notes/method-of-mixtures");
const loadPaper = () => import("../exam/papers/method-of-mixtures");
const loadLater = () => import("@pa/i18n/method-of-mixtures-later");
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-water").then((m) => m.WATER_LABELS);

// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(
  () => import("../mixtures/bench").then((m) => m.MixturesBenchStage),
  "bench",
);
const Trace = lazyPanel(() => import("../mixtures/bench").then((m) => m.ThermometerTrace), false);
const CloseUp = lazyPanel(
  () => import("../mixtures/bench").then((m) => m.ThermometerCloseUp),
  false,
);
const Shelf = lazyPanel(() => import("../mixtures/shelf").then((m) => m.MixturesShelf));
// The thermometer-reading drill, before the first reading only.
const Drill = lazyPanel(() => import("../mixtures/drill").then((m) => m.MixturesThermometerDrill));

const PreciseControl = lazyPanel(
  () => import("../precise-control").then((m) => m.PreciseControl),
  false,
);

const E = methodOfMixtures;
const METHOD = "water";
const APPARATUS = MIXTURES_APPARATUS[METHOD];
const LETTERS = lettersFor(METHOD);
/** A live mistake, raised the moment it is made (the coach's rule id and its words). */
type LiveRule =
  | "mixtures-read-before-peak"
  | "mixtures-thermometer-at-angle"
  | "mixtures-not-stirred"
  | "mixtures-not-covered";
const LIVE_KEY: Record<LiveRule, string> = {
  "mixtures-read-before-peak": "experiments.method-of-mixtures.coach.rising",
  "mixtures-thermometer-at-angle": "experiments.method-of-mixtures.coach.eye",
  "mixtures-not-stirred": "experiments.method-of-mixtures.coach.unstirred",
  "mixtures-not-covered": "experiments.method-of-mixtures.coach.uncovered",
};
const live = (rule: LiveRule, params: Record<string, string | number> = {}): Finding => ({
  rule,
  severity: "warning",
  skill: "measurement",
  key: LIVE_KEY[rule],
  params,
});
const P = "experiments.method-of-mixtures";
const HEATED = "method-of-mixtures.heated";
const deg = (c: number) => c.toFixed(1);
/** The first run's cold volume, cm³, as the question sets it. */
const FIRST_V = E.volumes[0];
/** The thermometer has no noise: one generator serves every reading. */
const rng = createRng(1);

/**
 * The method of mixtures (the approved board "The method of mixtures: reading the highest
 * temperature"): the same lab as the others, with the calorimeter, the thermometer's trace since
 * the pour, and a clock that runs on the pour's own time, so it carries on across a reload as the
 * real mixture would; then the shared table builder and graph sheet, and the experiment's own
 * analysis (W from where V against 1/T meets the V axis). Exam mode runs the same lab with the coach
 * off, against the clock.
 */
export function MethodOfMixturesScreen() {
  const lab = useLab(E.id, MIXTURES_PLOT, Object.keys(LIVE_KEY));
  const { handle, setRefusal, setAdvice, setStatus, consult, hush, finishChecked } = lab;
  const plot = useGraph(handle);
  // The table and graph marking rules, loaded from Build on.
  const { rules, waiting } = useMarkingRules(handle?.state.step);
  // The measuring cylinder as the student fills it: what it reads, and where their eye is.
  const [cylinder, setCylinder] = useState<number>(FIRST_V);
  const [cylinderEye, setCylinderEye] = useState<Eye>("level");
  const [thermometerEye, setThermometerEye] = useState<Eye>("level");
  // Pause and speed: the mixture settles and the mercury rises on the bench clock, kept in the
  // attempt, so a pause or a faster bench carries on across a reload.
  const clock = useEventClock(handle);

  const bench = useMemo(
    () => (handle ? replay(mixturesProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );
  // When this mixture's hot water reached 65 °C, and when it was poured, from the events: the
  // last of each since the calorimeter was last emptied.
  const times = useMemo(() => {
    const events = clock.events;
    const since = events.findLastIndex((e) => e.kind === "calorimeter.empty");
    const after = events.slice(since + 1);
    return {
      heated: after.findLast((e) => e.kind === HEATED)?.at,
      poured: after.findLast((e) => e.kind === "hot.pour")?.at,
    };
  }, [clock.events]);

  const poured = bench?.pouredAfter !== null && bench?.pouredAfter !== undefined;
  // Only while the bench is on screen: the table and the graph do not show its time, and drawing the
  // whole lab again four times a second there slowed the student's typing for nothing.
  const ticking = benchOnScreen(handle?.state.step) && (poured || times.heated !== undefined);
  const benchNow = clock.toBench(useNow(ticking));

  const t0 =
    poured && times.poured !== undefined ? Math.max(0, (benchNow - times.poured) / 1000) : 0;
  const second = Math.floor(t0);
  const view = useMemo(() => (bench ? mixturesAt(bench, t0) : undefined), [bench, t0]);
  // The trace, as far as the student has watched: never more points than its drawing can show.
  const trace = useMemo(() => {
    if (!bench || !poured) return [];
    return traceSeconds(second).map((s) => ({ t: s, reading: mixturesAt(bench, s).thermometer }));
  }, [bench, poured, second]);
  const peak = useMemo(() => (bench && poured ? mixturesPeak(bench) : undefined), [bench, poured]);

  const later = useLaterWords(
    handle?.state.step,
    "experiments.method-of-mixtures.measure.title",
    loadLater,
  );
  if (!handle || !bench || !view || waiting) {
    return <LogoLoader of={E.id} fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const stepIndex = STEPS.indexOf(state.step);
  const coachOn = coachIsOn(state);
  /** The hot water's temperature in this run, for the copy that names it: a what-if's may differ. */
  const heated = { hotAt: envOf(bench).hot };

  const act = (command: MixturesCommand) =>
    lab.act(command, decideMixtures(bench, command), (reason) =>
      t(`${P}.refused.${reason}` as MessageKey),
    );

  const building = state.step === "build";
  const measuring = state.step === "measure";
  const coldRead = cylinderRead(bench, "cold");
  const hotRead = cylinderRead(bench, "hot");
  const filled = coldRead !== null && hotRead !== null;
  const near = (a: number | null, b: number) => a !== null && Math.abs(a - b) < 0.5;
  const setUpRight = near(coldRead, FIRST_V) && near(hotRead, E.hot.volume) && bench.covered;

  const readings = state.readings
    .map(asMixturesReading)
    .filter((r): r is MixturesReading => r !== undefined);
  const procedure = runRules(MIXTURES_PROCEDURE_RULES, { readings });
  // The cylinder's check on the bench as it stands, as a reading of it would judge it.
  const benchReading = (b: MixturesBench): MixturesReading => ({
    id: "bench",
    volume: 0,
    start: 0,
    highest: 0,
    t: 0,
    cold: b.cold ?? 0,
    hot: b.hot ?? 0,
    covered: b.covered,
    stirring: true,
    pouredAfter: 0,
    coldAngle: b.coldAngle,
    hotAngle: b.hotAngle,
    thermometerAngle: 0,
    room: envOf(b).room,
    hotTemperature: envOf(b).hot,
  });
  const cylinderFinding = filled
    ? runRules([cylinderAtAngle], { readings: [benchReading(bench)] })
    : [];

  const levels = levelsOf(state);
  const { measureMarks, apparatusAuto, measureAuto } = levels;
  // The shelf comes first at Build: the parts the student picked are the ones on the bench.
  const shelf = mixturesShelfState(METHOD, handle.events);
  const shelfDone = shelf.done || stepIndex > STEPS.indexOf("build");
  const shelfLit = apparatusAuto ? APPARATUS.find((p) => !shelf.picked.has(p)) : undefined;
  const onBench = building && !shelfDone ? APPARATUS.filter((p) => shelf.picked.has(p)) : APPARATUS;
  // Guided measuring: the coach names the next thing to do, and lights its button.
  const taken =
    poured && readings.some((r) => bench.cold !== null && Math.abs(r.volume - bench.cold) < 1.5);
  const guide = mixturesGuide(
    bench,
    readings.map((r) => r.volume),
    { heated: times.heated !== undefined, t: t0, taken },
  );
  // The thermometer drill, before the first reading: nothing on the bench is lit meanwhile.
  const drilling = lab.drillDue(readings);
  const auto = ((building && apparatusAuto) || (measuring && measureAuto)) && !drilling;
  // Once the set-up is right the coach says to finish building: what comes next is Measure's.
  const coachNext = state.step === "build" && setUpRight ? undefined : guide.next;
  const cue = (m: typeof guide.next) =>
    auto && coachNext === m
      ? { "aria-current": "step" as const, className: "ring-2 ring-primary" }
      : {};
  const cylinderTarget =
    coachNext === "fill-cold" ? guide.volume : coachNext === "fill-hot" ? E.hot.volume : undefined;
  const readingText = (r: MixturesReading) =>
    t(`${P}.measure.reading`, {
      v: r.volume,
      start: deg(r.start),
      highest: deg(r.highest),
      rise: deg(r.highest - r.start),
    });

  // The table: V and T as measured, 1/T worked out. The graph: V against 1/T, carried back to the
  // V axis. The analysis: the slope from the triangle, V where the line meets the V axis, and W.
  const work = labWork(lab, handle, plot, rules, levels, {
    plot: MIXTURES_PLOT,
    // The range the student chooses is V's, which the question sets; T follows from it.
    spread: "V",
    fill: (table, newRowId) => mixturesReadingsIntoTable(table, readings, newRowId),
    readAt: "y-axis",
    graphRules: MIXTURES_GRAPH_RULES,
    // The line is read where it meets the V axis.
    reach: mixturesReach,
    expected: (view, columns, units) =>
      mixturesExpected(view.triangle, view.line, columns, units, lab.answers),
    analysisRules: MIXTURES_ANALYSIS_RULES,
  });
  const { units, expected, answerLine, view: graph } = work;
  const rightGraph = plotsVAgainstInverseT(work.columns);
  // W = −(where the line meets the V axis) − V₀: the intercept's least-squares uncertainty, and
  // the hot water's own reading on the cylinder, added as the worst case.
  const lineUncertainty = (() => {
    const { fit } = work;
    if (!fit || !rightGraph) return undefined;
    const hot = readingUncertainty(MEASURING_CYLINDER.resolution, "scale");
    const W = -fit.intercept - methodOfMixtures.hot.volume;
    const worked = fit.interceptError + hot;
    return {
      slope: fit.slopeError,
      W: { worked, percent: W !== 0 ? (100 * worked) / Math.abs(W) : Infinity },
    };
  })();
  // V over 1/T: cm³ over °C⁻¹ is cm³ °C.
  const slopeUnit = rightGraph ? "cm³ °C" : `${units.y} ${units.x}⁻¹`.trim();
  const slope = graph.triangle && slopeOf(graph.triangle, units);
  /** The V intercept as the student wrote it, or as worked out from their graph. */
  const interceptText = (() => {
    const typed = lab.answers.intercept;
    if (typed?.value) return `${typed.value} ${typed.unit}`.trim();
    return expected.intercept ? formatQuantity(expected.intercept, 3, "cm³") : "intercept";
  })();

  const panel = state.step === "tabulate" || state.step === "plot" || state.step === "analyse";

  // What the thermometer shows the student, read from where their eye is, to 0.1 °C.
  const shownAt = (b: MixturesBench, at: number) =>
    recordedTemperature(readThermometer(b, at, { rng, viewAngleDeg: EYE[thermometerEye] }));
  const shown = shownAt(bench, t0);
  const start = shownAt({ ...bench, pouredAfter: null }, 0);
  const rising = poured && mixturesAt(bench, t0 + 0.5).thermometer > view.thermometer;
  const lastTen = poured
    ? view.thermometer - mixturesAt(bench, Math.max(0, t0 - 10)).thermometer
    : 0;
  const unstirredCost =
    poured && !bench.stirring
      ? mixturesPeak({ ...bench, stirring: true }).temperature - (peak?.temperature ?? 0)
      : 0;

  const takeReading = async () => {
    // With the coach on, a wrong reading is marked at once with its reason, and not written down.
    if (coachOn && poured && !hasStopped(bench, t0) && peak) {
      await consult([
        live("mixtures-read-before-peak", {
          celsius: deg(peak.temperature - view.thermometer),
          seconds: Math.round(peak.at),
        }),
      ]);
      return;
    }
    if (coachOn && thermometerEye !== "level") {
      const off = parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE[thermometerEye]);
      await consult([live("mixtures-thermometer-at-angle", { celsius: deg(Math.abs(off)) })]);
      return;
    }
    hush();
    const data = mixturesReadingData(bench, {
      volume: Math.round(coldRead ?? 0),
      start,
      highest: shown,
      t: Number(t0.toFixed(1)),
      thermometerAngle: EYE[thermometerEye],
    });
    if (!data) {
      setRefusal(t(`${P}.measure.cannot`));
      return;
    }
    setRefusal(undefined);
    await lab.recordReading(data);
  };

  /**
   * Pour the hot water in. With the coach on, pouring with the lid off or before stirring is marked
   * at once with its reason; the pour goes ahead, so the student sees what it costs.
   */
  const pour = async () => {
    setAdvice([]);
    await act({
      type: "pour",
      after: Math.max(0, (clock.toBench(Date.now()) - times.heated!) / 1000),
    });
    if (coachOn && !bench.covered) await consult([live("mixtures-not-covered")]);
    else if (coachOn && !bench.stirring) await consult([live("mixtures-not-stirred")]);
  };
  /** "Fix it for me": the coach puts right what the student is stuck on. */
  const fix = async (rule: string) => {
    hush();
    if (rule === "mixtures-thermometer-at-angle") {
      setThermometerEye("level");
      setStatus(t(`${P}.coach.fixed.eye`));
    } else if (rule === "mixtures-not-stirred") {
      await act({ type: "stir", on: true });
      setStatus(t(`${P}.coach.fixed.stir`));
    } else if (rule === "mixtures-not-covered") {
      await act({ type: "cover", on: true });
      setStatus(t(`${P}.coach.fixed.lid`));
    } else setStatus(t(`${P}.coach.fixed.wait`));
  };

  const description = t(`${P}.bench`, {
    lid: t(bench.covered ? `${P}.bench.covered` : `${P}.bench.uncovered`),
    cold: Math.round((bench.cold ?? 0) + (poured ? (bench.hot ?? 0) : 0)),
    hot: poured ? 0 : Math.round(bench.hot ?? 0),
    reading: deg(shown),
  });
  // What the bench shows now: the stage's name, and the line over the instruments.
  const figTitle = !poured
    ? `${P}.fig.setup`
    : bench.stirring
      ? `${P}.fig.mixing`
      : `${P}.fig.unstirred`;

  const cylinderCard = (
    <div
      data-tour="cylinder"
      className="flex min-w-0 w-full flex-col gap-3 border border-border bg-surface p-3.5"
    >
      <span className="flex justify-between text-sm text-muted-foreground">
        {t(`${P}.cylinder.title`)}
        <span className="font-mono text-foreground">{cylinder} cm³</span>
      </span>
      <PreciseControl
        label={t(`${P}.cylinder.control`)}
        value={cylinder}
        unit="cm³"
        min={0}
        max={E.cylinderCapacity}
        leastCount={MEASURING_CYLINDER.resolution}
        fine={1}
        coarse={10}
        cue={
          auto && cylinderTarget !== undefined && cylinderTarget !== cylinder
            ? Math.sign(cylinderTarget - cylinder) *
              (Math.abs(cylinderTarget - cylinder) >= 10 ? 10 : 1)
            : undefined
        }
        onChange={setCylinder}
      />
      <span className="text-xs text-muted-foreground">{t(`${P}.cylinder.eye`)}</span>
      <EyeChoice
        words={P}
        label={t(`${P}.cylinder.eye`)}
        eye={cylinderEye}
        onChoose={setCylinderEye}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="flex-1"
          {...(cylinder === cylinderTarget ? cue("fill-cold") : {})}
          onClick={() =>
            void act({ type: "fill", vessel: "cold", to: cylinder, viewAngleDeg: EYE[cylinderEye] })
          }
        >
          {t(`${P}.cylinder.toCalorimeter`)}
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          {...(cylinder === cylinderTarget ? cue("fill-hot") : {})}
          onClick={() =>
            void act({ type: "fill", vessel: "hot", to: cylinder, viewAngleDeg: EYE[cylinderEye] })
          }
        >
          {t(`${P}.cylinder.toBeaker`)}
        </Button>
      </div>
    </div>
  );

  const thermometerCard = (
    <div className="flex min-w-0 w-full flex-col gap-2.5 border border-border bg-surface p-3.5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted-foreground">{t(`${P}.measure.thermometer`)}</span>
        <span className="font-mono text-[28px] leading-none">{deg(shown)} °C</span>
      </div>
      {poured && (
        <div className="flex justify-between text-sm text-muted-foreground">
          {t(`${P}.measure.since`)}
          <span className="font-mono text-foreground">{second} s</span>
        </div>
      )}
      {poured && measureMarks && (
        <span
          className={
            rising
              ? "self-start border border-warn px-2 py-0.5 text-xs text-warn"
              : "self-start border border-ok px-2 py-0.5 text-xs text-ok"
          }
        >
          {t(rising ? `${P}.measure.rising` : `${P}.measure.stopped`)}
        </span>
      )}
      <div className="flex gap-2">
        <Toggle
          on={bench.stirring}
          next={auto && coachNext === "stir"}
          disabled={poured}
          onPress={() => void act({ type: "stir", on: !bench.stirring })}
        >
          {t(bench.stirring ? `${P}.measure.stirring` : `${P}.measure.stir`)}
        </Toggle>
        <Toggle
          on={bench.covered}
          next={auto && coachNext === "lid"}
          disabled={poured}
          onPress={() => void act({ type: "cover", on: !bench.covered })}
        >
          {t(bench.covered ? `${P}.lid.on` : `${P}.lid.off`)}
        </Toggle>
      </div>
      <EyeChoice
        words={P}
        label={t(`${P}.cylinder.eye`)}
        eye={thermometerEye}
        onChoose={setThermometerEye}
      />
      <span className="text-xs text-muted-foreground">{t(`${P}.measure.eyeLevel`)}</span>
    </div>
  );

  const nextNote = !coachNext
    ? t("experiments.mixtures.build.done")
    : t(`${P}.next.${coachNext}` as MessageKey, {
        ...heated,
        v: guide.volume ?? "",
        temperature: guide.peak ? deg(guide.peak.temperature) : "",
        seconds: guide.peak ? Math.round(guide.peak.at) : "",
      });
  const measureTitle =
    !poured || !coachOn
      ? `${P}.measure.title`
      : !bench.stirring
        ? `${P}.measure.stirTitle`
        : rising
          ? `${P}.measure.watch`
          : `${P}.measure.title`;

  const main = panel ? (
    <WorkDesk
      lab={lab}
      work={work}
      spec={{
        standard: MIXTURES_STANDARD_TABLE,
        templates: MIXTURES_TEMPLATES,
        defaultTemplate: "single",
        instruments: MIXTURES_INSTRUMENTS,
        defaultKind: "temperature-difference",
        rowsNeeded: Math.max(MIXTURES_ROWS, new Set(readings.map((r) => r.volume)).size),
        readingsSummary: readings.length ? readings.map(readingText).join(" · ") : undefined,
      }}
      notReady={slope ? undefined : t("lab.analyse.needTriangle")}
    >
      {slope &&
        answerLine(
          "slope",
          slopeUnit,
          t(`${P}.analyse.slopeLead`, {
            rise: slope.rise.toFixed(1),
            run: slope.run.toFixed(4),
            yu: units.y,
            xu: units.x,
          }),
        )}
      {!rightGraph ? (
        <p className="font-sans text-sm text-soft">{t(`${P}.analyse.otherGraph`, work.symbols)}</p>
      ) : !graph.line ? (
        <p className="font-sans text-sm text-soft">{t(`${P}.analyse.needLine`)}</p>
      ) : (
        <>
          {answerLine("intercept", "cm³", t(`${P}.analyse.interceptLead`))}
          {answerLine("W", "cm³", t(`${P}.analyse.wLead`, { intercept: interceptText }))}
          {lineUncertainty && (
            <LineUncertainty
              slope={lineUncertainty.slope}
              quotes={[{ symbol: "W", unit: "cm³", ...lineUncertainty.W }]}
            />
          )}
        </>
      )}
    </WorkDesk>
  ) : drilling ? (
    <OpenDesk tour="drill">
      <Drill
        readings={[
          E.room,
          ...E.volumes.map((v) => mixturesPeak(correctMixturesBench(v)).temperature),
        ].map((c) => Number(c.toFixed(1)))}
        onDone={lab.finishDrill}
      />
    </OpenDesk>
  ) : building && !shelfDone ? (
    <OpenDesk tour="shelf">
      <Shelf
        method={METHOD}
        picked={shelf.picked}
        wrong={shelf.wrong}
        lit={shelfLit}
        onPick={(item) => void handle.record([{ kind: SHELF_EVENT[METHOD], data: { pick: item } }])}
      />
    </OpenDesk>
  ) : (
    <Stage
      label={`${t("experiments.mixtures.figure")}: ${t(figTitle)}`}
      status={lab.status ?? ""}
      parts={lab.labels && onBench.map((p) => [LETTERS[p], partName(p)] as const)}
      size="small"
      closeUp={
        (building || measuring) && (
          <div className="w-full">
            <CloseUp
              reading={view.thermometer}
              seem={parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE[thermometerEye])}
              caption={t(`${P}.closeUp`)}
            />
          </div>
        )
      }
    >
      <BenchStage
        figure={{
          parts: onBench,
          water: {
            calorimeter: (bench.cold ?? 0) + (poured ? (bench.hot ?? 0) : 0),
            beaker: poured ? 0 : (bench.hot ?? 0),
            cylinder: building || measuring ? Math.min(cylinder, E.cylinderCapacity) : 0,
          },
          layered: view.layered,
          thermometer: view.thermometer,
          covered: bench.covered,
          stroke: bench.stirring && poured ? (Math.sin(benchNow / 160) + 1) / 2 : 0,
          flame: times.heated === undefined && !poured && bench.hot !== null,
          ...(lab.labels ? { letters: LETTERS } : {}),
          label: description,
        }}
      />
    </Stage>
  );

  if (stepIndex >= STEPS.indexOf("build") && !later) return null;
  // What leaving it unstirred costs, from the model. The coach's own note carries it while it is
  // up, so the guide says it once.
  const unstirred = poured &&
    measureMarks &&
    !bench.stirring &&
    peak && {
      key: `${P}.measure.unstirred`,
      params: {
        reading: deg(shown),
        t: second,
        minutes: Math.round(peak.at / 60),
        celsius: deg(unstirredCost),
      },
    };
  const stirNoted = lab.benchAdvice.some((a) => a.finding.rule === "mixtures-not-stirred");
  /** The coach on a wrong move, at the top of the guide, beside the bench. */
  const benchNotes = lab.benchNotes(fix, (rule) => ({
    before: unstirred && rule === "mixtures-not-stirred" && (
      <span className="text-soft">
        {t(`${unstirred.key}.detail` as MessageKey, unstirred.params)}
      </span>
    ),
  }));
  /** The instruments the student works, in the guide. */
  const instruments = (
    <div className="flex flex-wrap items-stretch gap-3">
      <p className="m-0 w-full font-semibold">{t(figTitle)}</p>
      {poured ? (
        <div
          data-tour="trace"
          className="flex min-w-0 w-full flex-col gap-2 border border-border bg-surface p-3"
        >
          <span className="text-xs text-muted-foreground">{t(`${P}.measure.trace`)}</span>
          <Trace
            className="block h-auto w-full"
            points={trace}
            axes={{ time: t(`${P}.axes.time`), temperature: t(`${P}.axes.temperature`) }}
            label={t(`${P}.measure.traceLabel`, { t: second, reading: deg(shown) })}
          />
        </div>
      ) : (
        (building || measuring) && cylinderCard
      )}
      {thermometerCard}
    </div>
  );

  return (
    <LabFrame
      {...lab.frame}
      introduction={loadIntroduction}
      notes={loadNotes}
      examPaper={loadPaper}
      benchLabels={loadBenchLabels}
      topic={E.topic}
      live={liveReadings(WATER_LIVE, state.readings)}
      // V, the cold water in the calorimeter as the cylinder read it, recorded as a reading records
      // it. Not the cylinder's dial: between runs it is left at the hot water's volume.
      {...(coldRead === null ? {} : { liveSetting: Math.round(coldRead) })}
      handle={handle}
      spokenStep={spokenStepFor(P, heated)}
      playback={{
        tools: lab.tools,
        clock: clock.controls,
        // The header's reset: empty the calorimeter and start the run again.
        onReset: () => {
          hush();
          void act({ type: "empty" });
        },
      }}
      main={main}
      instructions={
        <>
          {!measuring && benchNotes}
          {building && !shelfDone && (
            <ShelfGuide
              words="experiments.mixtures"
              picked={APPARATUS.filter((p) => shelf.picked.has(p)).map(partName)}
              total={APPARATUS.length}
              all={shelf.all}
              onDone={() =>
                void handle.record([{ kind: SHELF_EVENT[METHOD], data: { done: true } }])
              }
            />
          )}
          {building && shelfDone && (
            <>
              <GuideTitle>{t(`${P}.build.title`)}</GuideTitle>
              <p className="text-soft">{t(`${P}.build.why`)}</p>
              {coachOn && <NextNote of="step">{nextNote}</NextNote>}
              {!drilling && instruments}
              <div className="flex flex-col gap-1.5">
                <CheckItem n={1} state={near(coldRead, FIRST_V) ? "done" : "current"}>
                  {t(`${P}.build.cold`)}
                </CheckItem>
                <CheckItem
                  n={2}
                  state={
                    near(hotRead, E.hot.volume)
                      ? "done"
                      : near(coldRead, FIRST_V)
                        ? "current"
                        : "todo"
                  }
                >
                  {t(`${P}.build.hot`)}
                </CheckItem>
                <CheckItem n={3} state={bench.covered ? "done" : filled ? "current" : "todo"}>
                  {t(`${P}.build.lid`)}
                </CheckItem>
              </div>
              {coachOn && setUpRight && cylinderFinding.length === 0 && (
                <p role="status" className="text-sm text-ok">
                  {t(`${P}.check.right`)}
                </p>
              )}
              {lab.adviceCards}
              <Button
                disabled={!setUpRight}
                onClick={() =>
                  void finishChecked(
                    cylinderFinding,
                    `build:${bench.coldAngle}:${bench.hotAngle}:${coldRead}:${hotRead}`,
                  )
                }
              >
                {t("lab.steps.finishBuilding")}
              </Button>
            </>
          )}
          {measuring && (
            <>
              <GuideTitle>{t(measureTitle)}</GuideTitle>
              {coachOn && <NextNote of="reading">{nextNote}</NextNote>}
              {!drilling && instruments}
              <p className="text-soft">
                {!poured
                  ? t(`${P}.measure.why`, heated)
                  : coachOn && bench.stirring && !rising
                    ? t(`${P}.measure.atHighest`, { reading: deg(shown), t: second })
                    : t(`${P}.measure.watchText`)}
              </p>
              <div className="flex flex-col gap-1.5">
                <CheckItem n={1} state={coldRead !== null ? "done" : "current"}>
                  {t(`${P}.measure.step1`, {
                    v: Math.round(coldRead ?? FIRST_V),
                    start: deg(start),
                  })}
                </CheckItem>
                <CheckItem n={2} state={poured ? "done" : coldRead !== null ? "current" : "todo"}>
                  {t(`${P}.measure.step2`, { ...heated, hot: Math.round(hotRead ?? E.hot.volume) })}
                </CheckItem>
                <CheckItem n={3} state={poured ? "current" : "todo"}>
                  {t(`${P}.measure.step3`)}
                </CheckItem>
              </div>
              <div className="flex gap-6 border border-border bg-background px-3.5 py-3 font-mono">
                <span className="flex flex-col">
                  <span className="font-sans text-xs text-muted-foreground">
                    {t(`${P}.measure.V`)}
                  </span>
                  {Math.round(coldRead ?? 0)} cm³
                </span>
                <span className="flex flex-col">
                  <span className="font-sans text-xs text-muted-foreground">
                    {t(`${P}.measure.starting`)}
                  </span>
                  {deg(start)} °C
                </span>
                <span className="flex flex-col">
                  <span className="font-sans text-xs text-muted-foreground">
                    {t(`${P}.measure.now`)}
                  </span>
                  {deg(shown)} °C
                </span>
              </div>
              {!poured && times.heated === undefined && (
                <Button
                  className="self-start"
                  disabled={!filled}
                  {...cue("heat")}
                  onClick={() => void handle.record([{ kind: HEATED, data: {} }])}
                >
                  {t(`${P}.measure.heat`, heated)}
                </Button>
              )}
              {!poured && times.heated !== undefined && (
                <>
                  <p className="text-soft">{t(`${P}.measure.heated`, heated)}</p>
                  <Button
                    data-tour="pour"
                    className="self-start"
                    {...cue("pour")}
                    onClick={() => void pour()}
                  >
                    {t(`${P}.measure.pour`)}
                  </Button>
                </>
              )}
              {coachOn && poured && bench.stirring && !rising && (
                <p className="text-soft">
                  {t(`${P}.measure.rise`, {
                    highest: deg(shown),
                    start: deg(start),
                    rise: deg(shown - start),
                  })}
                </p>
              )}
              {poured && (
                <Button className="self-start" {...cue("take")} onClick={() => void takeReading()}>
                  {t(`${P}.measure.take`)}
                </Button>
              )}
              {/* Under the controls, not over them: a correction must not move the button being pressed. */}
              {benchNotes}
              {poured && measureMarks && bench.stirring && rising && second >= 2 && (
                <div
                  role="status"
                  className="flex flex-col gap-2.5 border border-border bg-background p-3.5"
                >
                  <span className="font-semibold">{t(`${P}.measure.stillRising.title`)}</span>
                  <span className="text-soft">
                    {t(`${P}.measure.stillRising.detail`, { celsius: deg(lastTen) })}
                  </span>
                </div>
              )}
              {unstirred && !stirNoted && lab.card(unstirred)}
              {measureMarks && procedure.map((f) => lab.card(f))}
              {lab.adviceCards}
              {(poured || filled) && (
                <Button
                  variant="outline"
                  {...cue("empty")}
                  onClick={() => void act({ type: "empty" })}
                >
                  {t(`${P}.measure.empty`)}
                </Button>
              )}
              <div className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground">{t(`${P}.measure.readings`)}</span>
                {readings.length ? (
                  <ol className="flex flex-col gap-0.5 font-mono text-sm">
                    {readings.map((r) => (
                      <li key={r.id}>{readingText(r)}</li>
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
          {panel && <WorkGuide words={P} params={heated} work={work} />}
          {state.step === "report" && <ReportGuide id={E.id} />}
        </>
      }
      explanation={
        <Explanation
          words={P}
          params={heated}
          id={E.id}
          mode={handle.attempt.mode}
          equation={`V = 50 (${heated.hotAt} − θ₀) ⁄ T − (50 + W)`}
          symbols={["V", "T", "W"]}
        />
      }
      tips={<Tips words={P} />}
    />
  );
}
