"use client";

import { formatQuantity, interceptSum, runRules, type Finding, type Skill } from "@pa/analysis";
import { coachIsOn, replay, STEPS } from "@pa/engine";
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
import { t, type MessageKey } from "@pa/i18n";
// The lens copy is kept apart from the shared messages; this lab registers it.
import "@pa/i18n/converging-lens";
import { createRng, METRE_RULE, parallaxShift } from "@pa/instruments";
import { LogoLoader } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useMemo, useState } from "react";

import { Stage } from "../stage";
import { lineAcrossAxes, useGraph } from "../graph-sheet";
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
import { cm, HolderControl, OffAxisControl } from "../lens/controls";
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
  "converging-lens",
  () => import("../introduction/converging-lens"),
);
const loadNotes = () => import("../notes/converging-lens");
const loadPaper = () => import("../exam/papers/converging-lens");
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-lens").then((m) => m.LENS_LABELS);

// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(() => import("../lens/bench").then((m) => m.LensBenchStage), "bench");
const CloseUp = lazyPanel(() => import("../lens/bench").then((m) => m.LensCloseUp), false);
const Shelf = lazyPanel(() => import("../lens/shelf").then((m) => m.LensShelf));
// The scale-reading drill, before the first reading only.
const Drill = lazyPanel(() => import("../lens/drill").then((m) => m.LensScaleDrill));

const E = convergingLens;
const P = "experiments.converging-lens";
const L = "experiments.lens";
const METHOD = "screen";
const APPARATUS = LENS_APPARATUS[METHOD];
const LETTERS = lettersFor(METHOD);
/** The first reading's object distance, m, as the question sets it. */
const FIRST_U = E.objectDistances[0];
/** How far off square-on an eye "from the side" looks at the scale, degrees. */
const SIDE_ANGLE = 30;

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
  const lab = useLab(E.id, LENS_PLOT, Object.keys(LIVE_KEY));
  const { handle, setRefusal, show, setStatus, consult, hush, finishChecked } = lab;
  const plot = useGraph(handle);
  // The table and graph marking rules, loaded from Build on.
  const { rules, waiting } = useMarkingRules(handle?.state.step);
  // Where the student's eye is as they read the scale: straight down, or from the side.
  const [eyeSide, setEyeSide] = useState(false);

  const bench = useMemo(
    () => (handle ? replay(lensBenchProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );

  if (!handle || !bench || waiting) {
    return <LogoLoader of={E.id} fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const stepIndex = STEPS.indexOf(state.step);
  const coachOn = coachIsOn(state);

  const act = (command: LensBenchCommand) =>
    lab.act(command, decideLensBench(bench, command), (reason) =>
      t(`${P}.refused.${reason}` as MessageKey),
    );
  /** Several actions as one (the coach's fixes, reset): each decided after the ones before it. */
  const actAll = (commands: LensBenchCommand[]) =>
    lab.actAll(decideLensSequence(bench, commands).events, "slide");

  const building = state.step === "build";
  const measuring = state.step === "measure";
  const image = screenImage(bench.world, bench);
  const u = bench.lens - bench.object;
  const coaxial = Math.abs(bench.offAxis) <= E.coaxialTolerance;
  const atFirstU = Math.abs(u - FIRST_U) < 0.0005;

  const readings = state.readings
    .map(asLensReading)
    .filter((r): r is LensReading => r !== undefined);
  const showDrill = lab.drillDue(readings);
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

  const levels = levelsOf(state);
  const { apparatusAuto, measureAuto } = levels;
  const readingText = (r: LensReading) =>
    t(`${P}.measure.reading`, { u: r.u.toFixed(1), v: r.v.toFixed(1) });

  // The table: u and v as read, 1/u and 1/v worked out. The graph: 1/v against 1/u. The analysis:
  // m1 and m2 where the line meets the axes, and f = 2 / (m1 + m2).
  const work = labWork(lab, handle, plot, rules, levels, {
    plot: LENS_PLOT,
    // The range the student chooses is u's, which the question sets; v follows from it.
    spread: "u",
    fill: (table, newRowId) => lensReadingsIntoTable(table, readings, newRowId),
    readAt: "both-axes",
    graphRules: LENS_GRAPH_RULES,
    // Both axes start from zero, and the line runs on to meet each of them at 1/f.
    reach: (line, columns) => {
      const across =
        line && plotsInverseVAgainstInverseU(columns) ? lineAcrossAxes(line) : undefined;
      return {
        x: [0, ...(across ? [across.to.x] : [])],
        y: [0, ...(across ? [across.from.y] : [])],
      };
    },
    expected: (view, columns, units) => lensExpected(view.line, columns, units, lab.answers),
    analysisRules: LENS_ANALYSIS_RULES,
  });
  const { units, answerLine } = work;
  const rightGraph = plotsInverseVAgainstInverseU(work.columns);
  // f is a length in the unit the axes are the reciprocal of: cm⁻¹ gives cm.
  const fUnit = units.x.replace("⁻¹", "") || "cm";
  // f = 2 ⁄ (m₁ + m₂): its uncertainty from the sum's, the two intercepts' errors and their
  // covariance (interceptSum), carried through the reciprocal.
  const lineUncertainty = (() => {
    const { fit } = work;
    if (!fit || !rightGraph || !(fit.slope < 0)) return undefined;
    const sum = interceptSum(fit);
    if (!(sum.value > 0)) return undefined;
    const f = 2 / sum.value;
    const worked = (2 * sum.error) / sum.value ** 2;
    return { slope: fit.slopeError, f: { worked, percent: (100 * worked) / f } };
  })();
  const shownAnswer = (id: "m1" | "m2" | "f", unit: string, fallback: string) => {
    const typed = lab.answers[id];
    const want = work.expected[id];
    if (typed?.value) return `${typed.value} ${typed.unit}`.trim();
    return want ? formatQuantity(want, 3, unit) : fallback;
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
    hush();
    await lab.recordReading(data);
  };

  /** "Fix it for me": the coach does the next move the student is stuck on. */
  const fix = async (rule: string) => {
    hush();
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
    ...(lab.labels ? { letters: LETTERS } : {}),
    label: description,
  };
  // In an exam the candidate judges the image: the close-up shows it and says nothing about it.
  const closeUpCaption = t(`${P}.measure.closeUp.${coachOn ? imageState : "plain"}` as MessageKey);

  // The header's reset: the lens and the screen back where the bench started.
  const playback = {
    tools: lab.tools,
    onReset: () => {
      hush();
      void actAll([
        { type: "move", part: "screen", to: LENS_BENCH_START.screen },
        { type: "move", part: "lens", to: LENS_BENCH_START.lens },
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

  const main = panel ? (
    <WorkDesk
      lab={lab}
      work={work}
      spec={{
        standard: LENS_STANDARD_TABLE,
        templates: LENS_TEMPLATES,
        defaultTemplate: "single",
        instruments: LENS_INSTRUMENTS,
        defaultKind: "length",
        rowsNeeded: Math.max(LENS_ROWS, new Set(readings.map((r) => r.u)).size),
        readingsSummary: readings.length ? readings.map(readingText).join(" · ") : undefined,
      }}
      notReady={
        !rightGraph
          ? t(`${P}.analyse.otherGraph`, work.symbols)
          : !work.view.line
            ? t(`${P}.analyse.needLine`)
            : undefined
      }
    >
      {answerLine("m1", units.y, t(`${P}.analyse.m1Lead`))}
      {answerLine("m2", units.x, t(`${P}.analyse.m2Lead`))}
      {answerLine(
        "f",
        fUnit,
        t(`${P}.analyse.fLead`, {
          m1: shownAnswer("m1", units.y, "m₁"),
          m2: shownAnswer("m2", units.x, "m₂"),
        }),
      )}
      {lineUncertainty && (
        <LineUncertainty
          slope={lineUncertainty.slope}
          quotes={[{ symbol: "f", unit: fUnit, ...lineUncertainty.f }]}
        />
      )}
    </WorkDesk>
  ) : showDrill ? (
    <OpenDesk tour="drill">
      <Drill
        places={[
          ...E.objectDistances.map((d) => onScale(bench.object + d)),
          sharpScreenAt({ ...bench, lens: onScale(bench.object + FIRST_U) }) ?? bench.screen,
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
      closeUp={
        (building || measuring) && (
          <CloseUp
            figure={figure}
            holders={["screen"]}
            caption={closeUpCaption}
            className="w-full"
          />
        )
      }
    >
      <BenchStage
        figure={figure}
        movable={building || measuring ? ["lens", "screen"] : []}
        cue={cueHolder}
        onMove={(h, m) => act({ type: "move", part: h === "screen" ? "screen" : "lens", to: m })}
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
      live={liveReadings(LENS_LIVE, state.readings)}
      // u as the holders stand on the rule now, cm: amber in the first tile until it is measured.
      liveSetting={u * 100}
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
                    : buildNext === "gauze" && image.kind === "image"
                      ? t(`${P}.build.next.gauze`, {
                          mm: Math.round(Math.abs(image.offset) * 1000),
                          way: t(image.offset > 0 ? `${P}.build.above` : `${P}.build.below`),
                          action: t(bench.offAxis > 0 ? `${P}.build.lower` : `${P}.build.raise`),
                        })
                      : t(`${P}.build.next.done`)}
                </NextNote>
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
                <OffAxisControl
                  label={t(`${P}.build.gauzeControl`)}
                  at={bench.offAxis}
                  reach={GAUZE_REACH}
                  cue={apparatusAuto && buildNext === "gauze"}
                  onMove={(to) => void act({ type: "set-height", to })}
                />
              </div>
              {coachOn && atFirstU && coaxialFinding.length === 0 && (
                <p role="status" className="text-sm text-ok">
                  {t(`${P}.check.right`)}
                </p>
              )}
              {lab.adviceCards}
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
                          u: cm(guide.u!),
                          object: cm(bench.object),
                          to: cm(guide.lensTo!),
                        })
                      : guide.next === "focus"
                        ? t(`${P}.measure.next.focus`, { to: cm(guide.screenTo ?? bench.screen) })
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
                      onClick={() => void actAll(lensMoves(bench, guide.lensTo!))}
                    >
                      {t(`${P}.measure.goLens`, { to: cm(guide.lensTo ?? bench.lens) })}
                    </Button>
                  </KeepsPlace>
                )}
                <HolderControl
                  part="screen"
                  at={bench.screen}
                  cueTo={measureAuto && guide.next === "focus" ? guide.screenTo : undefined}
                  lit={lit(cueHolder === "screen")}
                  onMove={(to) => void act({ type: "move", part: "screen", to })}
                />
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
              {/* Under the controls, not over them: a correction must not move the button being pressed. */}
              {benchNotes}
              {lab.adviceCards}
              <ReadingsSoFar
                words={P}
                columns={["u", "v"]}
                rows={readings.map((r) => ({ id: r.id, cells: [r.u.toFixed(1), r.v.toFixed(1)] }))}
              />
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
          {panel && <WorkGuide words={P} work={work} />}
          {state.step === "report" && <ReportGuide id={E.id} />}
        </>
      }
      explanation={
        <Explanation
          words={P}
          id={E.id}
          mode={handle.attempt.mode}
          equation="1/u + 1/v = 1/f"
          symbols={["u", "v", "f"]}
        />
      }
      tips={<Tips words={P} />}
    />
  );
}
