"use client";

import { LogoLoader } from "@pa/ui";
import { formatQuantity, runRules, type Finding } from "@pa/analysis";
import { coachIsOn, replay, STEPS } from "@pa/engine";
import {
  asSolidReading,
  correctSolidBench,
  cWithUncertainty,
  decideSolid,
  hotSolid,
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
import { t, type MessageKey } from "@pa/i18n";
// The mixtures copy, the hot solid's with it, is kept apart from the shared messages.
import "@pa/i18n/method-of-mixtures-solid";
import { parallaxShift, quantise } from "@pa/instruments";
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
import { labWork, WorkDesk, WorkGuide } from "../lab-work";
import { lazyPanel, QuoteLine } from "../lazy-panels";
import { EYE, EyeChoice, Toggle, type Eye } from "../mixtures/controls";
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
  "method-of-mixtures-solid",
  () => import("../introduction/method-of-mixtures-solid"),
);
const loadNotes = () => import("../notes/method-of-mixtures-solid");
const loadPaper = () => import("../exam/papers/method-of-mixtures-solid");
const loadLater = () => import("@pa/i18n/method-of-mixtures-solid-later");
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-solid").then((m) => m.SOLID_LABELS);

const H = hotSolid;
const P = "experiments.method-of-mixtures-solid";
const LIFTED = "method-of-mixtures-solid.lifted";
const READ = "method-of-mixtures-solid.read";
const deg = (c: number) => c.toFixed(1);
const grams = (g: number) => `${g.toFixed(1)} g`;
// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(
  () => import("../mixtures/bench").then((m) => m.MixturesBenchStage),
  "bench",
);
const CloseUp = lazyPanel(
  () => import("../mixtures/bench").then((m) => m.ThermometerCloseUp),
  false,
);
const Shelf = lazyPanel(() => import("../mixtures/shelf").then((m) => m.MixturesShelf));
// The thermometer-reading drill, before the first reading only.
const Drill = lazyPanel(() => import("../mixtures/drill").then((m) => m.MixturesThermometerDrill));

const METHOD = "solid";
const APPARATUS = MIXTURES_APPARATUS[METHOD];
const LETTERS = lettersFor(METHOD);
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

/**
 * The method of mixtures with a hot solid (the approved board "The method of mixtures: a hot solid,
 * read every minute"): the same lab as the others, with the balance, the beaker of boiling water and
 * the calorimeter, and a clock that runs on the events' own times, so the move across and the
 * minutes since the solid went in carry on across a reload; then the shared table builder and
 * graph sheet (θ against t, read for its highest point), and c from the book's equation, with the
 * metal named once c is found (decision 7). Exam mode runs the same lab with the coach off.
 */
export function MethodOfMixturesSolidScreen() {
  const lab = useLab(H.id, SOLID_PLOT, Object.keys(LIVE_KEY));
  const { handle, setRefusal, setAdvice, setStatus, consult, hush, finishChecked } = lab;
  const plot = useGraph(handle);
  // The table and graph marking rules, loaded from Build on.
  const { rules, waiting } = useMarkingRules(handle?.state.step);
  // How the student moves the solid across, chosen before they put it in.
  const [shaken, setShaken] = useState(false);
  const [gently, setGently] = useState(false);
  const [eye, setEye] = useState<Eye>("level");
  // Pause and speed: the solid cools in the air and the water warms on the bench clock, kept in the
  // attempt, so a pause or a faster bench carries on across a reload.
  const clock = useEventClock(handle);

  const bench = useMemo(
    () => (handle ? replay(solidProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );
  // Since the calorimeter was last emptied: when the solid was lifted out, when it went in, and
  // the readings taken since, from the events.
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
  // Only while the bench is on screen: the table and the graph do not show its time, and drawing the
  // whole lab again four times a second there slowed the student's typing for nothing.
  const ticking = benchOnScreen(handle?.state.step) && (inside || run.lifted !== undefined);
  const benchNow = clock.toBench(useNow(ticking));
  const later = useLaterWords(
    handle?.state.step,
    "experiments.method-of-mixtures-solid.measure.moveTitle",
    loadLater,
  );
  if (!handle || !bench || waiting) {
    return <LogoLoader of={H.id} fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const stepIndex = STEPS.indexOf(state.step);
  const coachOn = coachIsOn(state);

  const act = (command: SolidCommand) =>
    lab.act(command, decideSolid(bench, command), (reason) =>
      t(`${P}.refused.${reason}` as MessageKey),
    );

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

  const levels = levelsOf(state);
  const { measureMarks, apparatusAuto, measureAuto } = levels;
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
  const drilling = lab.drillDue(readings);
  const auto = ((building && apparatusAuto) || (measuring && measureAuto)) && !drilling;
  // Once the set-up is right the coach says to finish building: what comes next is Measure's.
  const coachNext = state.step === "build" && setUpRight ? undefined : guide.next;
  const cue = (m: typeof guide.next, on = true) =>
    auto && on && coachNext === m
      ? { "aria-current": "step" as const, className: "ring-2 ring-primary" }
      : {};

  // The table: the last run's readings, t and θ. The graph: θ against t, a curve read for its
  // highest point. The analysis: T, the highest on the graph, and c from the book's equation.
  const tabulated = tabulatedRun(readings);
  const work = labWork(lab, handle, plot, rules, levels, {
    plot: SOLID_PLOT,
    fill: (table, newRowId) => solidReadingsIntoTable(table, tabulated, newRowId),
    readAt: "points",
    graphRules: SOLID_GRAPH_RULES,
    expected: (view, columns) => solidExpected(view.plotted, columns, tabulated, lab.answers),
    analysisRules: SOLID_ANALYSIS_RULES,
  });
  const { expected, answerLine } = work;
  /** T as the student wrote it, or as worked out from their graph. */
  const highestText = (() => {
    const typed = lab.answers.T;
    if (typed?.value) return `${typed.value} ${typed.unit}`.trim();
    return expected.T ? formatQuantity(expected.T, 3, "°C") : "T";
  })();
  // c's own uncertainty, from each reading's.
  const quoted =
    lab.uncertain &&
    tabulated &&
    expected.T &&
    expected.T.value > tabulated.start &&
    expected.T.value < H.boiling
      ? cWithUncertainty(tabulated, expected.T.value)
      : undefined;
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
    hush();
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
    await lab.recordReading(data);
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
    hush();
    if (rule === "solid-read-before-peak") return setStatus(t(`${P}.coach.fixed.early`));
    setShaken(true);
    setGently(true);
    setStatus(t(`${P}.coach.fixed.move`));
  };
  const nextNote = !coachNext
    ? t("experiments.mixtures.build.done")
    : t(`${P}.next.${coachNext}` as MessageKey, {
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
      className="flex min-w-0 w-full flex-col gap-3 border border-border bg-surface p-3.5"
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
      className="flex min-w-0 w-full flex-col gap-2.5 border border-border bg-surface p-3.5"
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
            <Toggle
              on={shaken}
              next={auto && coachNext === "put-in" && !shaken}
              onPress={() => setShaken(!shaken)}
            >
              {t(shaken ? `${P}.move.shaken` : `${P}.move.shake`)}
            </Toggle>
            <Toggle
              on={gently}
              next={auto && coachNext === "put-in" && shaken && !gently}
              onPress={() => setGently(!gently)}
            >
              {t(`${P}.move.lower`)}
            </Toggle>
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
    <div className="flex min-w-0 w-full flex-col gap-2.5 border border-border bg-surface p-3.5">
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
        <Toggle
          on={bench.stirring}
          next={auto && coachNext === "stir"}
          disabled={inside}
          onPress={() => void act({ type: "stir", on: !bench.stirring })}
        >
          {t(bench.stirring ? `${P}.stirring` : `${P}.stir`)}
        </Toggle>
        <Toggle
          on={bench.covered}
          next={auto && coachNext === "lid"}
          disabled={inside}
          onPress={() => void act({ type: "cover", on: !bench.covered })}
        >
          {t(bench.covered ? `${P}.lid.on` : `${P}.lid.off`)}
        </Toggle>
      </div>
      <EyeChoice words={P} label={t(`${P}.eye`)} eye={eye} onChoose={setEye} />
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
    <WorkDesk
      lab={lab}
      work={work}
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
      worstLinesOffered={false}
      notReady={
        plotsThetaAgainstT(work.columns) ? undefined : t(`${P}.analyse.otherGraph`, work.symbols)
      }
    >
      {answerLine("T", "°C", t(`${P}.analyse.tLead`))}
      {tabulated &&
        answerLine(
          "c",
          "J kg⁻¹ K⁻¹",
          t(`${P}.analyse.cLead`, {
            cc: H.given.calorimeter,
            cw: H.given.water,
            ms: (tabulated.solid / 1000).toFixed(4),
            mc: (tabulated.empty / 1000).toFixed(4),
            mw: ((tabulated.filled - tabulated.empty) / 1000).toFixed(4),
            t0: deg(tabulated.start),
            t: highestText.replace(" °C", ""),
          }),
        )}
      {quoted && (
        <QuoteLine
          symbol="c"
          unit="J kg⁻¹ K⁻¹"
          worked={quoted.uncertainty}
          percent={(100 * quoted.uncertainty) / quoted.value}
        />
      )}
    </WorkDesk>
  ) : drilling ? (
    <OpenDesk tour="drill">
      <Drill
        readings={[
          methodOfMixtures.room,
          solidPeak(correctSolidBench(bench.world)).temperature,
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
      label={`${t("experiments.mixtures.figure")}: ${t(`${P}.fig.${where}`)}`}
      status={lab.status ?? ""}
      parts={lab.labels && onBench.map((p) => [LETTERS[p], partName(p)] as const)}
      size="small"
      closeUp={
        (building || measuring) && (
          <div className="w-full">
            <CloseUp
              reading={solidThermometer(bench, t0)}
              seem={parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE[eye])}
              caption={t(`${P}.closeUp`)}
            />
          </div>
        )
      }
    >
      <BenchStage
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
          ...(lab.labels ? { letters: LETTERS } : {}),
          label: description,
        }}
      />
    </Stage>
  );

  if (stepIndex >= STEPS.indexOf("build") && !later) return null;
  /** The coach on a wrong move, at the top of the guide, beside the bench. */
  const benchNotes = lab.benchNotes(fix);
  /** The instruments the student works, in the guide. */
  const instruments = (
    <div className="flex flex-wrap items-stretch gap-3">
      <p className="m-0 w-full font-semibold">{t(`${P}.fig.${where}`)}</p>
      {building && balanceCard}
      {measuring && !inside && transferCard}
      {measuring && inside && minutesCard}
      {(building || measuring) && thermometerCard}
    </div>
  );

  return (
    <LabFrame
      {...lab.frame}
      introduction={loadIntroduction}
      notes={loadNotes}
      examPaper={loadPaper}
      benchLabels={loadBenchLabels}
      topic={H.topic}
      live={liveReadings(SOLID_LIVE, state.readings)}
      // m, the solid as the balance weighed it, once it is weighed.
      {...(w.solid === undefined ? {} : { liveSetting: w.solid })}
      handle={handle}
      spokenStep={spokenStepFor(P)}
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
              {coachOn && setUpRight && (
                <p role="status" className="text-sm text-ok">
                  {t(`${P}.check.right`, { water: deg((w.filled ?? 0) - (w.empty ?? 0)) })}
                </p>
              )}
              {lab.adviceCards}
              <Button disabled={!setUpRight} onClick={() => void lab.finishStep()}>
                {t("lab.steps.finishBuilding")}
              </Button>
            </>
          )}
          {measuring && (
            <>
              <GuideTitle>
                {t(
                  inside
                    ? wet && measureMarks
                      ? `${P}.measure.wetTitle`
                      : `${P}.measure.readTitle`
                    : `${P}.measure.moveTitle`,
                )}
              </GuideTitle>
              <p className="text-soft">
                {t(inside ? `${P}.measure.readText` : `${P}.measure.moveText`)}
              </p>
              {coachOn && <NextNote of="reading">{nextNote}</NextNote>}
              {!drilling && instruments}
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
                lab.card({ key: `${P}.measure.wet`, params: wet.params ?? {} })}
              {inside && (
                <Button className="self-start" {...cue("take")} onClick={() => void takeReading()}>
                  {t(`${P}.measure.take`)}
                </Button>
              )}
              {/* Under the controls, not over them: a correction must not move the button being pressed. */}
              {benchNotes}
              {measureMarks && procedure.map((f) => lab.card(f))}
              {lab.adviceCards}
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
          {panel && <WorkGuide words={P} work={work} />}
          {state.step === "report" && <ReportGuide id={H.id} />}
        </>
      }
      explanation={
        <Explanation
          words={P}
          id={H.id}
          mode={handle.attempt.mode}
          equation="m_s c_s (T_s − T) = (m_c c_c + m_w c_w)(T − T₀)"
          long
          last="given"
        />
      }
      tips={<Tips words={P} />}
    />
  );
}
