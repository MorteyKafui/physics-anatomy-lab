"use client";

import { runRules, type Finding, type Skill } from "@pa/analysis";
import { coachIsOn, replay, STEPS } from "@pa/engine";
import {
  asPinsReading,
  clearPinAt,
  decidePinsBench,
  decidePinsSequence,
  lensPins,
  onScale,
  PINS_ANALYSIS_RULES,
  PINS_BENCH_START,
  PINS_GRAPH_RULES,
  PINS_INSTRUMENTS,
  PINS_PLOT,
  PINS_PROCEDURE_RULES,
  PINS_ROWS,
  PINS_STANDARD_TABLE,
  PINS_TEMPLATES,
  type PinsBenchCommand,
  pinsBenchProjection,
  pinsExpected,
  pinsEyeView,
  pinsGuide,
  pinsMoves,
  type PinsReading,
  pinsReadingData,
  pinsReadingsIntoTable,
  pinsView,
  plotsXyAgainstXPlusY,
  readPosition,
  recordedPosition,
  slopeOf,
} from "@pa/experiments";
import { liveReadings } from "@pa/experiments/live-tiles";
import { PINS_LIVE } from "@pa/experiments/live-tiles-pins";
import { t, type MessageKey } from "@pa/i18n";
// The lens copy, the two-pin lab's with it, is kept apart from the shared messages.
import "@pa/i18n/converging-lens";
import { createRng } from "@pa/instruments";
import { LogoLoader } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useMemo } from "react";

import { Stage } from "../stage";
import { useGraph } from "../graph-sheet";
import {
  Explanation,
  GuideTitle,
  KeepsPlace,
  NextNote,
  OpenDesk,
  ReadingsSoFar,
  ReportGuide,
  ShelfGuide,
  Tips,
} from "../guide-parts";
import { labWork, LineUncertainty, WorkDesk, WorkGuide } from "../lab-work";
import { lazyPanel } from "../lazy-panels";
import { LabFrame, spokenStepFor } from "../lab-frame";
import { cm, HolderControl, MM, OffAxisControl } from "../lens/controls";
import { CheckItem } from "../parts";
import {
  LENS_APPARATUS,
  lensShelfState,
  lettersFor,
  partName,
  SHELF_EVENT,
} from "../lens/shelf-state";
import { levelsOf, useLab } from "../use-lab";
import { useMarkingRules } from "../use-marking-rules";
import { introductionOf } from "../introduction/use-introduction";

/** Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): loaded after the bench. */
const loadIntroduction = introductionOf(
  "converging-lens-pins",
  () => import("../introduction/converging-lens-pins"),
);
const loadNotes = () => import("../notes/converging-lens-pins");
const loadPaper = () => import("../exam/papers/converging-lens-pins");
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-pins").then((m) => m.PINS_LABELS);

// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(() => import("../lens/bench").then((m) => m.LensBenchStage), "bench");
const EyeViews = lazyPanel(() => import("../lens/bench").then((m) => m.PinsEyeViews), false);
const Shelf = lazyPanel(() => import("../lens/shelf").then((m) => m.LensShelf));
// The scale-reading drill, before the first reading only.
const Drill = lazyPanel(() => import("../lens/drill").then((m) => m.LensScaleDrill));

const E = lensPins;
const P = "experiments.converging-lens-pins";
const L = "experiments.lens";
const METHOD = "pins";
const APPARATUS = LENS_APPARATUS[METHOD];
const LETTERS = lettersFor(METHOD);
/** The first reading's object distance, m, as the question sets it. */
const FIRST_X = E.objectDistances[0];

/** A live mistake on the bench, raised the moment it is made. */
type LiveRule = "pins-parallax-left" | "pins-eye-off-axis" | "pins-tips-off-axis" | "pins-no-image";
const LIVE_KEY: Record<LiveRule, string> = {
  "pins-parallax-left": `${P}.coach.parallax`,
  "pins-eye-off-axis": `${P}.coach.eye`,
  "pins-tips-off-axis": "findings.pins.tipsOffAxis",
  "pins-no-image": `${P}.coach.noImage`,
};
const LIVE_SKILL: Record<LiveRule, Skill> = {
  "pins-parallax-left": "measurement",
  "pins-eye-off-axis": "measurement",
  "pins-tips-off-axis": "apparatus",
  "pins-no-image": "apparatus",
};
const live = (rule: LiveRule, params: Record<string, string | number>): Finding => ({
  rule,
  severity: "warning",
  skill: LIVE_SKILL[rule],
  key: LIVE_KEY[rule],
  params,
});

/**
 * The converging lens with two pins (the approved board "The converging lens: two pins and no
 * parallax"), to the simple pendulum's standard: the same Anatomy bench as the screen method,
 * Meet the apparatus, the shelf, a coach that marks a reading with parallax at once and explains
 * it, guided measuring with precise controls, and the view through the lens as the head moves.
 * Exam mode runs the same lab with the coach off, against the clock.
 */
export function ConvergingLensPinsScreen() {
  const lab = useLab(E.id, PINS_PLOT, Object.keys(LIVE_KEY));
  const { handle, setRefusal, show, setStatus, consult, hush, finishChecked } = lab;
  const plot = useGraph(handle);
  // The table and graph marking rules, loaded from Build on.
  const { rules, waiting } = useMarkingRules(handle?.state.step);

  const bench = useMemo(
    () => (handle ? replay(pinsBenchProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );
  // The view through the lens takes a few milliseconds: worked out only when the bench changes.
  const view = useMemo(() => (bench ? pinsView(bench.world, bench) : undefined), [bench]);
  const eyeViews = useMemo(() => (bench ? pinsEyeView(bench.world, bench) : undefined), [bench]);

  if (!handle || !bench || !view || waiting) {
    return <LogoLoader of={E.id} fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const stepIndex = STEPS.indexOf(state.step);
  const coachOn = coachIsOn(state);

  const act = (command: PinsBenchCommand) =>
    lab.act(command, decidePinsBench(bench, command), (reason) =>
      t(`${P}.refused.${reason}` as MessageKey),
    );
  /** Several actions as one (the coach's fixes, reset): each decided after the ones before it. */
  const actAll = (commands: PinsBenchCommand[]) =>
    lab.actAll(decidePinsSequence(bench, commands).events, "slide");

  const building = state.step === "build";
  const measuring = state.step === "measure";
  const x = bench.lens - bench.object;
  const atFirstX = Math.abs(x - FIRST_X) < 0.0005;
  const level = (h: number) => Math.abs(h) < MM / 2;
  const tipsLevel = level(bench.objectTip) && level(bench.pinTip);

  const readings = state.readings
    .map(asPinsReading)
    .filter((r): r is PinsReading => r !== undefined);
  const showDrill = lab.drillDue(readings);
  const procedure = runRules(PINS_PROCEDURE_RULES, { readings });
  // The tips' check on the bench as it stands, as a reading of it would judge it.
  const tipFinding =
    view.kind === "image"
      ? runRules(
          PINS_PROCEDURE_RULES.filter((r) => r.id === "pins-tips-off-axis"),
          {
            readings: [
              {
                id: "bench",
                x: 0,
                y: 0,
                s: 0,
                at: 0,
                atOnAxis: 0,
                left: 0,
                eye: 0,
                tipGap: view.tipGap,
                readFrom: "centre",
              },
            ],
          },
        )
      : [];

  const levels = levelsOf(state);
  const { apparatusAuto, measureAuto } = levels;
  const readingText = (r: PinsReading) =>
    t(`${P}.measure.reading`, { x: r.x.toFixed(1), y: r.y.toFixed(1) });

  // The table: x and y as read, xy and (x + y) worked out. The graph: xy against (x + y). The
  // analysis: the slope from the triangle, and f, which is the slope.
  const work = labWork(lab, handle, plot, rules, levels, {
    plot: PINS_PLOT,
    // The range the student chooses is x's, which the question sets; y follows from it.
    spread: "x",
    fill: (table, newRowId) => pinsReadingsIntoTable(table, readings, newRowId),
    readAt: false,
    graphRules: PINS_GRAPH_RULES,
    expected: (view, columns, units) => pinsExpected(view.triangle, columns, units, lab.answers),
    analysisRules: PINS_ANALYSIS_RULES,
  });
  const { units, answerLine, fit } = work;
  const rightGraph = plotsXyAgainstXPlusY(work.columns);
  // xy over (x + y): cm² over cm is cm.
  const slopeUnit = units.x || "cm";
  const slope = work.view.triangle && slopeOf(work.view.triangle, units);

  const panel = state.step === "tabulate" || state.step === "plot" || state.step === "analyse";

  // The shelf comes first at Build: the parts the student picked are the ones on the bench.
  const shelf = lensShelfState(METHOD, handle.events);
  const shelfDone = shelf.done || stepIndex > STEPS.indexOf("build");
  const shelfLit = apparatusAuto ? APPARATUS.find((p) => !shelf.picked.has(p)) : undefined;
  const onBench = building && !shelfDone ? APPARATUS.filter((p) => shelf.picked.has(p)) : APPARATUS;

  // Guided measuring: the coach names the next reading, and lights the control for the next move.
  const guide = pinsGuide(
    bench,
    readings.map((r) => r.x),
  );
  const buildNext = !atFirstX ? "lens" : !level(bench.objectTip) ? "tip" : "done";
  const firstLensTo = onScale(bench.object + FIRST_X);
  const cueHolder =
    building && shelfDone
      ? buildNext === "lens"
        ? ("lens" as const)
        : undefined
      : measuring
        ? guide.next === "lens"
          ? ("lens" as const)
          : guide.next === "find"
            ? ("pin-search" as const)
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
        : guide.pinTo !== undefined
          ? { holder: "pin-search" as const, at: guide.pinTo }
          : undefined
      : show && building && buildNext === "lens"
        ? { holder: "lens" as const, at: firstLensTo }
        : undefined;

  const takeReading = async () => {
    if (view.kind !== "image") {
      if (coachOn) await consult([live("pins-no-image", { x: cm(x) })]);
      else setRefusal(t(`${P}.measure.cannot`));
      return;
    }
    // With the coach on, a reading with parallax or the eye off the axis is marked at once.
    if (coachOn && Math.abs(bench.eye) > E.eyeTolerance) {
      await consult([live("pins-eye-off-axis", { mm: Math.round(Math.abs(bench.eye) * 1000) })]);
      return;
    }
    if (coachOn && !view.clear) {
      await consult([
        live("pins-parallax-left", {
          cm: cm(Math.abs(view.y - view.at)),
          way: t(view.y > view.at ? `${P}.coach.parallax.further` : `${P}.coach.parallax.nearer`),
        }),
      ]);
      return;
    }
    const rng = createRng((handle.attempt.seed ^ (readings.length + 1)) >>> 0);
    const read = (m: number) => recordedPosition(readPosition(m, { rng }));
    const lensAt = read(bench.lens);
    const data = pinsReadingData(bench, {
      x: Number((lensAt - read(bench.object)).toFixed(1)),
      y: Number((read(bench.pin) - lensAt).toFixed(1)),
    });
    if (!data) {
      setRefusal(t(`${P}.measure.cannot`));
      return;
    }
    setRefusal(undefined);
    hush();
    await lab.recordReading(data);
  };

  /** "Fix it for me": the coach does the move the student is stuck on. */
  const fix = async (rule: string) => {
    hush();
    if (rule === "pins-eye-off-axis") {
      await act({ type: "set-eye", to: 0 });
      setStatus(t(`${P}.coach.fixed.eye`));
      return;
    }
    if (rule === "pins-tips-off-axis") {
      await actAll([
        { type: "set-tip", pin: "object", to: 0 },
        { type: "set-tip", pin: "search", to: 0 },
      ]);
      setStatus(t(`${P}.coach.fixed.tip`));
      return;
    }
    if (guide.lensTo === undefined) return;
    await actAll(pinsMoves(bench, guide.lensTo, guide.pinTo));
    setStatus(
      rule === "pins-no-image"
        ? t(`${P}.coach.fixed.lens`, { to: cm(guide.lensTo) })
        : t(`${P}.coach.fixed.find`, { to: cm(guide.pinTo ?? bench.pin) }),
    );
  };

  const clear = view.kind === "image" && view.clear && view.tipGap <= E.tipTolerance;
  const description = t(`${P}.bench`, {
    object: cm(bench.object),
    lens: cm(bench.lens),
    pin: cm(bench.pin),
    image: t(
      view.kind !== "image"
        ? `${P}.bench.none`
        : clear
          ? `${P}.bench.clear`
          : `${P}.bench.parallax`,
    ),
  });
  const sides = ["left", "centre", "right"] as const;
  const viewLabel = (i: number) => {
    const w = eyeViews?.[i];
    const where = t(`${P}.eye.${sides[i]!}`);
    if (!w) return t(`${P}.eye.none`, { where });
    return Math.abs(w.across) < 1 && Math.abs(w.up) < 1
      ? t(`${P}.eye.together`, { where })
      : t(w.across > 0 ? `${P}.eye.toLeft` : `${P}.eye.toRight`, { where });
  };
  const figure = {
    parts: onBench,
    at: { "pin-object": bench.object, lens: bench.lens, "pin-search": bench.pin },
    tips: { "pin-object": bench.objectTip, "pin-search": bench.pinTip },
    ...(cueHolder && (apparatusAuto || measureAuto) ? { marks: [cueHolder] } : {}),
    target,
    ...(lab.labels ? { letters: LETTERS } : {}),
    label: description,
  };

  const playback = {
    tools: lab.tools,
    onReset: () => {
      hush();
      void actAll([
        { type: "move", part: "pin", to: PINS_BENCH_START.pin },
        { type: "move", part: "lens", to: PINS_BENCH_START.lens },
      ]);
    },
  };

  const lensControl = (
    <HolderControl
      part="lens"
      at={bench.lens}
      cueTo={apparatusAuto && building && buildNext === "lens" ? firstLensTo : undefined}
      lit={lit(cueHolder === "lens")}
      onMove={(to) => void act({ type: "move", part: "lens", to })}
    />
  );
  const tipControl = (pin: "object" | "search") => (
    <div data-control={`tip-${pin}`} {...lit(building && pin === "object" && buildNext === "tip")}>
      <OffAxisControl
        label={t(`${P}.build.tipControl.${pin}`)}
        at={pin === "object" ? bench.objectTip : bench.pinTip}
        reach={E.reach}
        cue={apparatusAuto && building && pin === "object" && buildNext === "tip"}
        onMove={(to) => void act({ type: "set-tip", pin, to })}
      />
    </div>
  );

  const main = panel ? (
    <WorkDesk
      lab={lab}
      work={work}
      spec={{
        standard: PINS_STANDARD_TABLE,
        templates: PINS_TEMPLATES,
        defaultTemplate: "single",
        instruments: PINS_INSTRUMENTS,
        defaultKind: "length",
        rowsNeeded: Math.max(PINS_ROWS, new Set(readings.map((r) => r.x)).size),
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
            run: slope.run.toFixed(1),
            yu: units.y,
            xu: units.x,
          }),
        )}
      {rightGraph ? (
        <>
          {answerLine("f", slopeUnit, t(`${P}.analyse.fLead`))}
          {/* f is the slope itself: its uncertainty is the slope's. */}
          {fit && fit.slope > 0 && (
            <LineUncertainty
              slope={fit.slopeError}
              quotes={[
                {
                  symbol: "f",
                  unit: slopeUnit,
                  worked: fit.slopeError,
                  percent: (100 * fit.slopeError) / fit.slope,
                },
              ]}
            />
          )}
        </>
      ) : (
        <p className="font-sans text-sm text-soft">{t(`${P}.analyse.otherGraph`, work.symbols)}</p>
      )}
    </WorkDesk>
  ) : showDrill ? (
    <OpenDesk tour="drill">
      <Drill
        places={[
          ...E.objectDistances.map((d) => onScale(bench.object + d)),
          clearPinAt({ ...bench, lens: onScale(bench.object + FIRST_X), eye: 0 }) ?? bench.pin,
        ].map((m) => Number((m * 100).toFixed(1)))}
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
      label={t(`${L}.figure`)}
      status={lab.status ?? ""}
      parts={lab.labels && onBench.map((p) => [LETTERS[p], partName(p)] as const)}
      size="wide"
      closeUp={
        (building || measuring) && (
          <EyeViews
            views={[0, 1, 2].map((i) =>
              eyeViews?.[i] ? { across: eyeViews[i]!.across, up: eyeViews[i]!.up } : undefined,
            )}
            labels={[0, 1, 2].map(viewLabel)}
            sideNames={sides.map((s) => t(`${P}.eye.${s}`))}
            caption={t(`${P}.measure.through`)}
            // In an exam the candidate judges the parallax for themselves.
            {...(coachOn
              ? {
                  verdict: {
                    clear,
                    text: t(
                      view.kind !== "image"
                        ? `${P}.measure.noImage`
                        : clear
                          ? `${P}.measure.clear`
                          : `${P}.measure.parallax`,
                    ),
                  },
                }
              : {})}
          />
        )
      }
    >
      <BenchStage
        figure={figure}
        movable={building || measuring ? ["lens", "pin-search"] : []}
        cue={cueHolder}
        onMove={(h, m) => act({ type: "move", part: h === "pin-search" ? "pin" : "lens", to: m })}
      />
    </Stage>
  );

  /** The coach on a wrong move, at the top of the guide, beside the bench. */
  const benchNotes = lab.benchNotes(fix, () => ({
    after: show && target && (
      <span className="text-soft">{t(`${L}.coach.target`, { to: cm(target.at) })}</span>
    ),
  }));

  return (
    <LabFrame
      {...lab.frame}
      introduction={loadIntroduction}
      notes={loadNotes}
      examPaper={loadPaper}
      benchLabels={loadBenchLabels}
      topic={E.topic}
      live={liveReadings(PINS_LIVE, state.readings)}
      // x as the holders stand on the rule now, cm: amber in the first tile until it is measured.
      liveSetting={x * 100}
      handle={handle}
      spokenStep={spokenStepFor(P)}
      playback={playback}
      main={main}
      instructions={
        <>
          {!measuring && benchNotes}
          {building && !shelfDone && (
            <ShelfGuide
              words={L}
              picked={APPARATUS.filter((p) => shelf.picked.has(p)).map(partName)}
              total={APPARATUS.length}
              all={shelf.all}
              bar
              onDone={() =>
                void handle.record([{ kind: SHELF_EVENT[METHOD], data: { done: true } }])
              }
            />
          )}
          {building && shelfDone && (
            <>
              <GuideTitle>{t(`${P}.build.title`)}</GuideTitle>
              <p className="text-soft">{t(`${P}.build.why`)}</p>
              {coachOn && (
                <NextNote of="step">
                  {buildNext === "lens"
                    ? t(`${P}.build.next.lens`, { to: cm(firstLensTo) })
                    : buildNext === "tip"
                      ? t(`${P}.build.next.tip`, {
                          mm: Math.round(Math.abs(bench.objectTip) * 1000),
                          way: t(bench.objectTip > 0 ? `${P}.build.above` : `${P}.build.below`),
                          action: t(
                            bench.objectTip > 0
                              ? `${P}.build.lower.object`
                              : `${P}.build.raise.object`,
                          ),
                        })
                      : t(`${P}.build.next.done`)}
                </NextNote>
              )}
              <div className="flex flex-col gap-1.5">
                <CheckItem n={1} state={atFirstX ? "done" : "current"}>
                  {t(`${P}.build.x`)}
                </CheckItem>
                <CheckItem n={2} state={tipsLevel ? "done" : atFirstX ? "current" : "todo"}>
                  {t(`${P}.build.level`)}
                </CheckItem>
              </div>
              <div data-tour="lens-control">{lensControl}</div>
              <div data-tour="tips" className="flex flex-col gap-3">
                {tipControl("object")}
                {tipControl("search")}
              </div>
              {coachOn && atFirstX && tipFinding.length === 0 && (
                <p role="status" className="text-sm text-ok">
                  {t(`${P}.check.right`)}
                </p>
              )}
              {lab.adviceCards}
              <Button
                onClick={() =>
                  void finishChecked(
                    tipFinding,
                    `build:${bench.objectTip}:${bench.pinTip}:${bench.lens - bench.object}`,
                  )
                }
              >
                {t("lab.steps.finishBuilding")}
              </Button>
            </>
          )}
          {measuring && (
            <>
              <GuideTitle>{t(`${P}.measure.title`)}</GuideTitle>
              <p className="text-soft">{t(`${P}.measure.why`)}</p>
              {coachOn && (
                <NextNote of="reading">
                  {guide.next === "done"
                    ? t(`${P}.measure.next.done`)
                    : guide.next === "lens"
                      ? t(`${P}.measure.next.lens`, {
                          x: cm(guide.x!),
                          object: cm(bench.object),
                          to: cm(guide.lensTo!),
                        })
                      : guide.next === "eye"
                        ? t(`${P}.measure.next.eye`)
                        : guide.next === "find"
                          ? t(`${P}.measure.next.find`, { to: cm(guide.pinTo ?? bench.pin) })
                          : t(`${P}.measure.next.take`)}
                </NextNote>
              )}
              <div data-tour="controls" className="flex flex-col gap-3">
                {lensControl}
                {coachOn && measureAuto && (
                  <KeepsPlace shown={guide.next === "lens" && guide.lensTo !== undefined}>
                    <Button
                      variant="outline"
                      aria-current={guide.next === "lens" ? "step" : undefined}
                      {...lit(guide.next === "lens")}
                      onClick={() => void actAll(pinsMoves(bench, guide.lensTo!))}
                    >
                      {t(`${P}.measure.goLens`, { to: cm(guide.lensTo ?? bench.lens) })}
                    </Button>
                  </KeepsPlace>
                )}
                <HolderControl
                  part="pin"
                  at={bench.pin}
                  cueTo={measureAuto && guide.next === "find" ? guide.pinTo : undefined}
                  lit={lit(cueHolder === "pin-search")}
                  onMove={(to) => void act({ type: "move", part: "pin", to })}
                />
                <div data-tour="eye" data-control="eye" {...lit(guide.next === "eye")}>
                  <OffAxisControl
                    label={t(`${P}.measure.eyeLevel`)}
                    at={bench.eye}
                    reach={E.reach}
                    cue={measureAuto && guide.next === "eye"}
                    onMove={(to) => void act({ type: "set-eye", to })}
                  />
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
              {/* Under the controls, not over them: a correction must not move the button being pressed. */}
              {benchNotes}
              {lab.adviceCards}
              <ReadingsSoFar
                words={P}
                columns={["x", "y"]}
                rows={readings.map((r) => ({ id: r.id, cells: [r.x.toFixed(1), r.y.toFixed(1)] }))}
              />
              <Button
                disabled={!readings.length}
                {...lit(guide.next === "done")}
                onClick={() => void finishChecked(procedure, `measure:${readings.length}`)}
              >
                {t("lab.steps.finishMeasuring")}
              </Button>
            </>
          )}
          {panel && <WorkGuide words={P} work={work} />}
          {state.step === "report" && <ReportGuide id={E.id} />}
        </>
      }
      explanation={
        <Explanation
          words={P}
          id={E.id}
          mode={handle.attempt.mode}
          equation="xy = f (x + y)"
          symbols={["x", "y", "f"]}
        />
      }
      tips={<Tips words={P} />}
    />
  );
}
