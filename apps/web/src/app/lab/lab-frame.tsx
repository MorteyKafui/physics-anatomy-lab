"use client";

import {
  coachIsOn,
  decideExam,
  EMPTY_EXAM,
  examProjection,
  frontier,
  replay,
  STEPS,
  type Advice,
  type Step,
} from "@pa/engine";
import { hasMessage, t } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button, buttonVariants } from "@pa/ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@pa/ui/components/tabs";
import { Tip } from "@pa/ui/components/tip";
import {
  BookOpenIcon,
  CameraIcon,
  ChevronLeftIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  SkipBackIcon,
  Volume2Icon,
} from "@pa/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { TourStop } from "@pa/ui/components/tour";

import { useDeviceFlag } from "./drills/use-device-flag";
import {
  ExamBar,
  LessonButton,
  LessonPanel,
  LessonTicked,
  LiveTileRow,
  PracticalWhatIf,
  ScenarioBar,
  StartPicker,
  Tour,
  WhatChanged,
} from "./lazy-panels";
import { AssistMenu, HelpLevelSelect, SoundMenu } from "./lab-controls";
import { inWhatIf, percentDone, shownNeighbour, shownSteps, stepFromLink } from "./lab-steps";
import { PracticalSwitch, ShareLink } from "./lab-switch";
import { Rail, StepStrip } from "./parts";
import type { LiveReadings } from "@pa/experiments/live-tiles";
import type { BenchLabels } from "@pa/experiments/bench-labels";

import { BenchOverlay } from "./bench-overlay";
import type { Lesson } from "@pa/experiments/lesson";

import { HelpMenu } from "./help-menu";
import { lessonProgress, saveDeviceTicks, ticked } from "./lesson-progress";
import { hasStepTour, loadStepTour } from "./step-tours";
import { UncertaintySwitch } from "./uncertainty-switch";
import type { useAudio } from "./use-audio";
import { backToPractice, type AttemptHandle } from "./use-attempt";
import type { BenchClock } from "./use-bench-clock";

type Audio = ReturnType<typeof useAudio>;
type LabelsUi = typeof import("./bench-labels");

const msg = (key: string, params?: Record<string, string | number>) =>
  hasMessage(key) ? t(key, params) : "";

/** Whether a key press came from a form field, where letters are typing, not shortcuts. */
export const inField = (e: KeyboardEvent) =>
  (e.target as HTMLElement | null)?.closest?.("input, select, textarea, [contenteditable]") != null;

/**
 * What the coach says at each step of a practical whose copy follows the usual keys: the step's
 * title, then why it matters (or the question's text). A step without its own copy is named.
 */
export const spokenStepFor =
  (prefix: string, params?: Record<string, string | number>) =>
  (step: Step): string => {
    const title = msg(`${prefix}.${step}.title`, params);
    if (!title) return t(`lab.steps.${step}`);
    const more = msg(`${prefix}.${step}.why`, params) || msg(`${prefix}.${step}.text`, params);
    return more ? `${title}. ${more}` : title;
  };

/**
 * The bench's playback, for a practical whose bench runs on a bench clock: reset the step, pause,
 * and the speed. Step back is in every practical's toolbar. `tools` are the practical's own
 * toggles in the same toolbar (Labels, the magnifier).
 */
export type FramePlayback = {
  /** A practical whose bench has no clock (Ohm's law) leaves out pause and speed. */
  clock?: Pick<BenchClock, "playing" | "setPlaying" | "speed" | "nextSpeed">;
  onReset: () => void;
  tools?: ReactNode;
};

/** The coach panel's tabs. An exam keeps the first alone: the explanation gives the working, the
 * revision sheet and the answer checker, and the tips give model precautions, which are marked. */
const COACH_TABS = ["instructions", "explanation", "tips"] as const;

/**
 * The lab around a practical's bench, the same for every practical: the rail, the header with its
 * playback, settings (help level, help per skill, uncertainties, sound, help, share) and camera,
 * the exam bar, the coach panel with its tabs, the spoken coach and its captions, and the step
 * strip. A practical gives only what is its own: the bench or the step's panel, each step's
 * instructions, its explanation and its tips, and the extras its bench has (count-along, what-if,
 * playback, the magnifier). So every setting and every kind of help reaches all six practicals.
 */
export function LabFrame({
  experimentId,
  handle,
  audio,
  uncertain,
  setUncertain,
  main,
  instructions,
  explanation,
  tips,
  advice,
  rowOf,
  spokenStep,
  playback,
  snapshot,
  snapshotsTaken,
  onWhatIf,
  banner,
  overlay,
  stepOpen,
  review,
  countAlong = false,
  live,
  liveSetting,
  benchLabels,
  lesson,
  lessonParams,
}: {
  experimentId: string;
  handle: AttemptHandle;
  audio: Audio;
  uncertain: boolean;
  setUncertain: (on: boolean) => void;
  /** The centre of the lab: the bench, or the table, graph or analysis at those steps. */
  main: ReactNode;
  /** The current step's instructions, for the coach panel. */
  instructions: ReactNode;
  explanation: ReactNode;
  tips: ReactNode;
  /** The coach's corrections at this step: each is spoken once at each level it reaches. */
  advice: readonly Advice[];
  /** A finding's row, as the student numbers it, for the spoken correction. */
  rowOf?: (f: { rows?: readonly string[] }) => number | "";
  /** What the coach says on arriving at a step, and what Read aloud reads. */
  spokenStep: (step: Step) => string;
  /** The bench's playback (reset, pause, speed) and the practical's own toggles. */
  playback?: FramePlayback;
  /** Takes a snapshot of what the step shows: the camera button and C call it. */
  snapshot?: () => void;
  /**
   * How many snapshots the student has, counted when one was last taken (by the camera or on
   * finishing a step): each time it changes, the frame says "Fig. n taken".
   */
  snapshotsTaken?: { n: number; at: number };
  /** Opens the practical's What if panel: in the rail on a wide screen, the header on a phone. */
  onWhatIf?: () => void;
  /** A bar under the header, such as the what-if scenario's. */
  banner?: ReactNode;
  /** Drawn outside the layout: the count-along, the what-if sheet. */
  overlay?: ReactNode;
  /** Which steps the strip lets the student open. By default, every step up to the frontier. */
  stepOpen?: (step: Step) => boolean;
  /** The review after the steps, where the practical has one. */
  review?: { href: string; open: boolean };
  /** Whether the sound menu offers the count-along. */
  countAlong?: boolean;
  /** The student's own readings for the live tiles and What changed (LiveTiles board). */
  live?: LiveReadings;
  /** The quantity the student sets, as it is on the bench now, in the first tile's unit. */
  liveSetting?: number;
  /**
   * Loads the practical's right and wrong labels, Tricky steps and step times (GoodBadLabels
   * board): @pa/experiments/bench-labels-<practical>, loaded after the bench.
   */
  benchLabels?: () => Promise<BenchLabels>;
  /** The practical's goals, difficulty and time (LessonDetails board), from its lesson module. */
  lesson?: Lesson;
  /** The practical's own numbers in its goals' words, such as the pendulum's swings. */
  lessonParams?: Record<string, string | number>;
}) {
  const router = useRouter();
  const state = handle.state;
  const [tab, setTab] = useState("instructions");
  const showHint = useCallback(() => setTab("tips"), []);
  const examMode = handle.attempt.mode === "exam";
  // What if (FixExperiment board): a practical may give its own, as the pendulum does; every other
  // practical has the shared panel, which loads the first time it opens.
  const [whatIf, setWhatIf] = useState({ open: false, used: false });
  const openSharedWhatIf = useCallback(() => setWhatIf({ open: true, used: true }), []);
  const whatIfOpen = onWhatIf ?? openSharedWhatIf;
  // Review after Analyse (FixExperiment board): every practical has one. A practical may give its
  // own; otherwise it opens once Analyse is done, never in an exam or a what-if run.
  const analysed = state.completed.includes("analyse");
  const reviewLink = useMemo(
    () =>
      review ?? {
        href: `/lab/${experimentId}/review`,
        open: analysed && !examMode && handle.attempt.mode !== "what-if",
      },
    [review, experimentId, analysed, examMode, handle.attempt.mode],
  );

  // Exam mode: the clock, from the attempt's own events.
  const exam = useMemo(() => replay(examProjection, handle.attempt, handle.events), [handle]);
  const handIn = useCallback(
    async (auto: boolean) => {
      const now = replay(examProjection, handle.attempt, handle.events);
      const d = decideExam(handle.attempt.mode, now, { type: "hand-in", auto });
      if (d.ok) await handle.record(d.events);
      router.push(`/lab/${experimentId}/exam`);
    },
    [handle, router, experimentId],
  );
  const examNow = examMode ? exam : EMPTY_EXAM;

  // The lesson details (LessonDetails board): each goal ticks itself when its step is finished
  // with no mistake for its skill left open, worked out from the attempt's own events. Not in an exam
  // or a what-if run. The list is open at the start, and folds into its button once Build begins;
  // the button opens it again.
  const guided = handle.attempt.mode === "guided";
  const showLesson = lesson !== undefined && guided;
  const progress = useMemo(
    () =>
      lesson && guided
        ? lessonProgress(lesson, handle.attempt, handle.events, state.completed)
        : [],
    [lesson, guided, handle.attempt, handle.events, state.completed],
  );
  const tickedSteps = progress
    .filter((p) => ticked(p.state))
    .map((p) => p.goal.step)
    .join(" ");
  useEffect(() => {
    if (progress.length) saveDeviceTicks(experimentId, progress);
    // Saved when the ticks change, not at every event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experimentId, tickedSteps]);
  // The goal that has just ticked: its tick draws in, and a note says so for a few seconds. It
  // waits until the next step is on screen, and the list does not open for it: the bench stays put.
  const [fresh, setFresh] = useState<string>();
  const [seenTicks, setSeenTicks] = useState(tickedSteps);
  if (tickedSteps !== seenTicks) {
    const before = new Set(seenTicks.split(" "));
    const added = tickedSteps.split(" ").find((s) => s && !before.has(s));
    if (added !== state.step) {
      setSeenTicks(tickedSteps);
      if (added) setFresh(added);
    }
  }
  useEffect(() => {
    if (!fresh) return;
    const id = setTimeout(() => setFresh(undefined), 6000);
    return () => clearTimeout(id);
  }, [fresh]);
  const [lessonPick, setLessonPick] = useState<boolean>();
  const beforeBuild = STEPS.indexOf(state.step) < STEPS.indexOf("build");
  const lessonOpen = lessonPick ?? beforeBuild;
  const toggleLesson = useCallback(() => setLessonPick(!lessonOpen), [lessonOpen]);
  const lessonButton = useMemo(
    () =>
      showLesson ? (
        <LessonButton progress={progress} open={lessonOpen} onToggle={toggleLesson} />
      ) : undefined,
    [showLesson, progress, lessonOpen, toggleLesson],
  );

  // The spoken coach: each step's instructions as the student arrives, and on turning sound on.
  const { say, read } = audio;
  const soundOn = audio.settings.on;
  const step = state.step;
  const line = spokenStep(step);
  useEffect(() => {
    if (soundOn) say(line, "step");
    // Said once per step: a new line for the same step (a reading taken) is not said again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, soundOn, say]);

  // What changed is said once for each new reading, when sound is on (LiveTiles board).
  const sayLive = useCallback((line: string) => say(line, "correction"), [say]);
  const showLive = !examMode && step === "measure" && live !== undefined && live.tiles.length > 0;

  // Every correction the coach raises, said once at each level it reaches.
  const spoken = useRef(new Set<string>());
  useEffect(() => {
    for (const a of advice) {
      const id = `${a.finding.rule}:${a.level}`;
      if (spoken.current.has(id)) continue;
      spoken.current.add(id);
      const params = { ...a.finding.params, row: rowOf?.(a.finding) ?? "" };
      const parts = [msg(`${a.finding.key}.title`, params), msg(`${a.finding.key}.detail`, params)];
      if (a.level === "demonstrate") parts.push(msg(`${a.finding.key}.demonstrate`, params));
      say(parts.filter(Boolean).join(". "), "correction");
    }
  }, [advice, say, rowOf]);

  // Snapshots: "Fig. n taken" for a few seconds after one is taken.
  const [snapNote, setSnapNote] = useState<string>();
  const [seenSnapshot, setSeenSnapshot] = useState(snapshotsTaken);
  if (snapshotsTaken !== seenSnapshot) {
    setSeenSnapshot(snapshotsTaken);
    if (snapshotsTaken) setSnapNote(t("lab.snapshot.taken", { n: snapshotsTaken.n }));
  }
  const snapshotRef = useRef(snapshot);
  useEffect(() => {
    snapshotRef.current = snapshot;
  });
  const snap = useCallback(() => snapshotRef.current?.(), []);
  const takeSnapshot = snapshot ? snap : undefined;
  useEffect(() => {
    if (!snapNote) return;
    const id = setTimeout(() => setSnapNote(undefined), 5000);
    return () => clearTimeout(id);
  }, [snapNote]);
  // C takes a snapshot, anywhere outside a form field.
  useEffect(() => {
    if (!takeSnapshot) return;
    const onKey = (e: KeyboardEvent) => {
      if (inField(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        takeSnapshot();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [takeSnapshot]);

  // The first-run tour (Tour board): offered once per practical on this device, never in an
  // exam, and replayed from Help. It points at what the frame itself draws, so every practical
  // has it.
  const [tourSeen, markTourSeen] = useDeviceFlag(`tour:lab:${experimentId}`);
  const [smallSeen, markSmallSeen] = useDeviceFlag("lab:small-screen");
  const [touring, setTouring] = useState<"screen" | "step" | null>(null);
  const [picking, setPicking] = useState(false);
  const openTour = useCallback(() => {
    setTab("instructions");
    setTouring("screen");
  }, []);
  const tourStops = useMemo(() => tourStopsFor(experimentId), [experimentId]);
  // Each step's own tour, in the practical's words (step-tours.ts): offered the first time the
  // student reaches the step, once the screen tour is seen, and replayed from Help.

  const [stepSeen, markStepSeen] = useDeviceFlag(`tour:lab:${experimentId}:${state.step}`);
  // Only the parts on the screen now: Build shows the shelf first and the tray after it, so the
  // tour counts what the student can see ("Stop 1 of 2"), and Help shows the rest later.
  const [shownStops, setShownStops] = useState<TourStop[]>([]);
  const openStepTour = useCallback(() => {
    setTab("instructions");
    void loadStepTour(experimentId, state.step).then((stops) => {
      const here = stops.filter((s) => document.querySelector(s.target));
      setShownStops(here.length ? here : stops);
      setTouring("step");
    });
  }, [experimentId, state.step]);
  const stepTourOn = !examMode && hasStepTour(experimentId, state.step);

  // The rail and the step strip are drawn again only when what they show changes, not at every
  // tap in the lab (master plan, "Performance budgets").
  const railHelp = useMemo(
    () => (
      <HelpMenu
        onHint={showHint}
        coachOn={!examMode}
        place="rail"
        onTour={openTour}
        fixHref={`/lab/${experimentId}/fix`}
        {...(stepTourOn
          ? { onStepTour: openStepTour, stepName: t(`lab.steps.${state.step}`) }
          : {})}
      />
    ),
    [showHint, examMode, openTour, stepTourOn, openStepTour, state.step, experimentId],
  );
  const steps = useMemo(() => shownSteps(experimentId), [experimentId]);

  // Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): loaded once
  // the lab has drawn its bench, with their words, so the first download carries neither.
  const [labelled, setLabelled] = useState<{ data: BenchLabels; ui: LabelsUi }>();
  const [labelsOn, setLabelsOn] = useState(true);
  useEffect(() => {
    if (!benchLabels) return;
    let live = true;
    void Promise.all([benchLabels(), import("./bench-labels")]).then(
      ([data, ui]) => live && setLabelled({ data, ui }),
    );
    return () => {
      live = false;
    };
  }, [benchLabels]);
  const marks = useMemo(
    () => labelled && labelled.ui.stepMarks(labelled.data, steps),
    [labelled, steps],
  );
  const stepLabels = (!examMode && labelled?.data.labels[state.step]) || undefined;
  const pins = useMemo(
    () =>
      labelled && stepLabels && labelsOn ? (
        <labelled.ui.BenchPins labels={stepLabels} />
      ) : undefined,
    [labelled, stepLabels, labelsOn],
  );
  const toggleLabels = useCallback(() => setLabelsOn((on) => !on), []);
  const defaultOpen = useCallback(
    (s: Step) =>
      STEPS.indexOf(s) <= STEPS.indexOf(frontier(state)) && inWhatIf(handle.attempt.mode, s),
    [state, handle.attempt.mode],
  );
  const goToStep = useCallback(
    (s: Step) => void handle.dispatch({ type: "go-to-step", step: s }),
    [handle],
  );
  // ← and → move between the steps the strip lets the student open (StepCamera board), anywhere
  // but a box they are typing in or a control that takes the arrows itself.
  const isOpen = stepOpen ?? defaultOpen;
  // A link can ask for a step, "?step=measure" (the revision sheet's "See it"). The lab goes there
  // if the student has reached it, and says so if not. It never moves an exam or a what-if run: in
  // a what-if it says how to get back to practice. The frame is drawn only in the browser, once
  // the attempt is open. Asked once: the address is then the lab's own.
  const [asked] = useState(() =>
    examMode || typeof window === "undefined"
      ? undefined
      : stepFromLink(experimentId, window.location.search),
  );
  const [linkNote, setLinkNote] = useState(() =>
    asked && handle.attempt.mode === "what-if"
      ? t("lab.steps.notInWhatIf", { step: t(`lab.steps.${asked}`), back: t("lab.whatIf.back") })
      : asked && asked !== step && !isOpen(asked)
        ? t("lab.steps.notOpen", { step: t(`lab.steps.${asked}`), here: t(`lab.steps.${step}`) })
        : undefined,
  );
  const goToAsked = useRef(asked && asked !== step && !linkNote ? asked : undefined);
  useEffect(() => {
    if (!asked) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("step");
    window.history.replaceState(window.history.state, "", url);
    if (goToAsked.current) goToStep(goToAsked.current);
    goToAsked.current = undefined;
  }, [asked, goToStep]);
  useEffect(() => {
    if (!linkNote) return;
    const id = setTimeout(() => setLinkNote(undefined), 8000);
    return () => clearTimeout(id);
  }, [linkNote]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (
        !by ||
        e.defaultPrevented ||
        inField(e) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      const el = e.target as Element;
      if (
        el.closest?.(
          '[role="slider"], [role="group"][tabindex], [data-workspace], [role="tablist"]',
        )
      )
        return;
      const to = shownNeighbour(experimentId, step, by);
      if (!to || !isOpen(to)) return;
      e.preventDefault();
      goToStep(to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [experimentId, step, isOpen, goToStep]);
  const headerAudio = useMemo(
    () => ({
      settings: audio.settings,
      update: audio.update,
      canSpeak: audio.canSpeak,
      voices: audio.voices,
    }),
    [audio.settings, audio.update, audio.canSpeak, audio.voices],
  );

  return (
    <BenchOverlay.Provider value={pins}>
      {overlay}
      {whatIf.used && (
        <PracticalWhatIf
          experiment={experimentId}
          open={whatIf.open}
          onOpenChange={(open) => setWhatIf((w) => ({ ...w, open }))}
        />
      )}
      <div className="flex min-h-dvh bg-background text-foreground md:h-dvh">
        <Rail
          current="lab"
          experimentId={experimentId}
          help={railHelp}
          {...(examMode || !whatIfOpen ? {} : { onWhatIf: whatIfOpen })}
        />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <FrameHeader
            experimentId={experimentId}
            handle={handle}
            audio={headerAudio}
            uncertain={uncertain}
            setUncertain={setUncertain}
            onHint={showHint}
            playback={playback}
            onSnapshot={takeSnapshot}
            onTour={examMode ? undefined : openTour}
            onStepTour={stepTourOn ? openStepTour : undefined}
            onWhatIf={whatIfOpen}
            countAlong={countAlong}
            lessonButton={lessonButton}
          />
          {showLesson && lessonOpen && (
            <LessonPanel
              experimentId={experimentId}
              lesson={lesson}
              progress={progress}
              {...(lessonParams ? { params: lessonParams } : {})}
              {...(fresh ? { fresh } : {})}
            />
          )}
          {banner ??
            (handle.attempt.mode === "what-if" && (
              <ScenarioBar experiment={experimentId} events={handle.events} />
            ))}
          {/* On a phone the lab works, but the bench is small: say so once, and let them carry on. */}
          {smallSeen === false && (
            <div
              role="note"
              className="flex items-start gap-3 border-b border-border bg-surface px-5 py-2.5 text-sm md:hidden"
            >
              <span className="flex-1">{t("lab.smallScreen.text")}</span>
              <Button size="sm" variant="ghost" onClick={markSmallSeen}>
                {t("lab.smallScreen.ok")}
              </Button>
            </div>
          )}
          {!examMode && tourSeen === false && !touring && (
            <div
              role="region"
              aria-label={t("lab.tour.offerLabel")}
              className="flex flex-wrap items-center gap-3 border-b border-border bg-accent-wash px-5 py-2.5 text-sm"
            >
              <span>{t("lab.tour.offer")}</span>
              <Button size="sm" onClick={openTour}>
                {t("lab.tour.take")}
              </Button>
              <Button size="sm" variant="ghost" onClick={markTourSeen}>
                {t("lab.tour.notNow")}
              </Button>
            </div>
          )}
          {stepTourOn && tourSeen === true && stepSeen === false && !touring && (
            <div
              role="region"
              aria-label={t("lab.tour.stepOfferLabel")}
              className="flex flex-wrap items-center gap-3 border-b border-border bg-accent-wash px-5 py-2.5 text-sm"
            >
              <span>{t("lab.tour.stepOffer", { step: t(`lab.steps.${state.step}`) })}</span>
              <Button size="sm" onClick={openStepTour}>
                {t("lab.tour.showMe")}
              </Button>
              <Button size="sm" variant="ghost" onClick={markStepSeen}>
                {t("lab.tour.notNow")}
              </Button>
            </div>
          )}
          {touring && (
            <Tour
              stops={touring === "step" ? shownStops : tourStops}
              words={{
                label:
                  touring === "step"
                    ? t("lab.tour.stepLabel", { step: t(`lab.steps.${state.step}`) })
                    : t("lab.tour.label"),
                stop: (n, count) => t("lab.tour.stop", { n, count }),
                skip: t("lab.tour.skip"),
                back: t("lab.tour.back"),
                next: t("lab.tour.next"),
                finish: t("lab.tour.finish"),
              }}
              onClose={(finished) => {
                const was = touring;
                setTouring(null);
                if (was === "step") return markStepSeen();
                markTourSeen();
                if (finished) setPicking(true);
              }}
            />
          )}
          {picking && <StartPicker onClose={() => setPicking(false)} />}
          {examMode && examNow.startedAt !== undefined && examNow.handedInAt === undefined && (
            <ExamBar startedAt={examNow.startedAt} onHandIn={(auto) => void handIn(auto)} />
          )}
          {examMode && examNow.handedInAt !== undefined && (
            <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border bg-surface px-5 py-3 text-sm">
              <span>{examNow.auto ? t("exam.timeUp") : t("exam.handedIn")}</span>
              <Link
                href={`/lab/${experimentId}/exam`}
                className="font-semibold underline underline-offset-2"
              >
                {t("exam.seeScript")}
              </Link>
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() =>
                  void backToPractice(experimentId).then(() => window.location.reload())
                }
              >
                {t("exam.backToPractice")}
              </button>
            </div>
          )}
          <div className="h-[3px] bg-border md:hidden" aria-hidden>
            <div
              className="h-[3px] bg-primary"
              style={{ width: `${percentDone(experimentId, state.completed)}%` }}
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {showLive && (
                <LiveTileRow
                  experiment={experimentId}
                  live={live}
                  {...(liveSetting === undefined ? {} : { setting: liveSetting })}
                />
              )}
              <div data-tour="bench" className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
                {main}
              </div>
            </div>
            <aside
              data-tour="coach"
              aria-label={t("lab.coach.label")}
              className="flex min-w-0 flex-col border-border bg-surface md:w-[380px] md:overflow-y-auto md:border-l"
            >
              <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
                <TabsList
                  variant="line"
                  className="h-auto! w-full justify-start gap-5 border-b border-border px-5 py-0"
                >
                  {(examMode ? COACH_TABS.slice(0, 1) : COACH_TABS).map((v) => (
                    <TabsTrigger
                      key={v}
                      value={v}
                      className="flex-none px-0 py-3.5 text-sm after:bg-primary"
                    >
                      {t(`lab.coach.${v}`)}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <TabsContent value="instructions" className="flex flex-col gap-3.5 p-5">
                  {/* Read aloud: for a student who learns by listening, whether or not the
                      coach's voice is on. */}
                  {!examMode && line && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-2 self-start text-muted-foreground"
                      onClick={() => read(line)}
                    >
                      <Volume2Icon aria-hidden />
                      {t("lab.audio.readAloud")}
                    </Button>
                  )}
                  {instructions}
                  {labelled && stepLabels && (
                    <labelled.ui.LabelCards
                      experiment={experimentId}
                      labels={stepLabels}
                      on={labelsOn}
                      onToggle={toggleLabels}
                    />
                  )}
                  {labelled && !examMode && labelled.data.tricky.includes(state.step) && (
                    <labelled.ui.TrickyCard
                      experiment={experimentId}
                      step={state.step}
                      labelled={stepLabels !== undefined}
                    />
                  )}
                  {showLive && (
                    <WhatChanged
                      experiment={experimentId}
                      live={live}
                      {...(soundOn ? { say: sayLive } : {})}
                      {...(liveSetting === undefined ? {} : { setting: liveSetting })}
                    />
                  )}
                  {/* Fix the experiment (FixExperiment board): offered at the end of Analyse in
                      every practical, never in an exam. */}
                  {!examMode && state.step === "analyse" && (
                    <div className="flex flex-col gap-2 border border-border bg-background p-3.5">
                      <span className="font-semibold">{t("lab.fix.title")}</span>
                      <span className="text-sm text-soft">{t("lab.fix.text")}</span>
                      <Link
                        prefetch={false}
                        href={`/lab/${experimentId}/fix`}
                        className={cn(buttonVariants({ variant: "outline" }), "self-start")}
                      >
                        {t("lab.fix.start")}
                      </Link>
                    </div>
                  )}
                </TabsContent>
                {!examMode && (
                  <>
                    <TabsContent value="explanation" className="flex flex-col gap-3.5 p-5">
                      {explanation}
                    </TabsContent>
                    <TabsContent value="tips" className="flex flex-col gap-3 p-5">
                      {tips}
                    </TabsContent>
                  </>
                )}
              </Tabs>
            </aside>
          </div>

          {/* "Fig. n taken", for a few seconds after a snapshot. Clicks pass through it, so it
              never gets in the way of the bench or the graph sheet. */}
          <div
            role="status"
            data-frame-notes
            className="pointer-events-none fixed right-4 bottom-24 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2 md:right-7"
          >
            {fresh && (
              <LessonTicked
                experimentId={experimentId}
                step={fresh}
                {...(lessonParams ? { params: lessonParams } : {})}
              />
            )}
            {snapNote && (
              <div className="flex items-center gap-3 bg-foreground px-3.5 py-3 text-sm text-background">
                <CameraIcon className="size-4" aria-hidden />
                <span>{snapNote}</span>
              </div>
            )}
            {linkNote && !snapNote && (
              <p className="m-0 max-w-[340px] bg-foreground px-3.5 py-3 text-sm text-background">
                {linkNote}
              </p>
            )}
          </div>
          {audio.settings.on && (
            <p
              role="status"
              aria-label={t("lab.audio.caption")}
              className="min-h-10 border-t border-border bg-surface px-5 py-2.5 text-sm"
            >
              {audio.caption}
            </p>
          )}
          <StepStrip
            steps={steps}
            current={state.step}
            completed={state.completed}
            open={stepOpen ?? defaultOpen}
            onGo={goToStep}
            review={reviewLink}
            {...(marks ? { marks } : {})}
          />
        </div>
      </div>
    </BenchOverlay.Provider>
  );
}

/**
 * The lab's header: the practical and its step, the playback bar, the help level, sound, help,
 * share and the camera. It is drawn again only when one of its own settings or the attempt
 * changes, so a tap on Start or Count a pass does not draw it again.
 */
const FrameHeader = memo(function FrameHeader({
  experimentId,
  handle,
  audio,
  uncertain,
  setUncertain,
  onHint,
  playback,
  onSnapshot,
  onWhatIf,
  countAlong,
  onTour,
  onStepTour,
  lessonButton,
}: {
  experimentId: string;
  handle: AttemptHandle;
  audio: Pick<Audio, "settings" | "update" | "canSpeak" | "voices">;
  uncertain: boolean;
  setUncertain: (on: boolean) => void;
  onHint: () => void;
  playback: FramePlayback | undefined;
  onSnapshot: (() => void) | undefined;
  onWhatIf: (() => void) | undefined;
  countAlong: boolean;
  onTour: (() => void) | undefined;
  onStepTour: (() => void) | undefined;
  /** The lesson details' button, which opens the list of goals. */
  lessonButton: ReactNode;
}) {
  const state = handle.state;
  const back = shownNeighbour(experimentId, state.step, -1);
  const clock = playback?.clock;
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border px-5 py-3 min-[1440px]:gap-x-5">
      <Link
        prefetch={false}
        href="/"
        aria-label={t("lab.header.back")}
        className="flex size-11 items-center justify-center md:hidden"
      >
        <ChevronLeftIcon className="size-5" aria-hidden />
      </Link>
      <PracticalSwitch current={experimentId} step={state.step} completed={state.completed} />
      <div
        role="toolbar"
        aria-label={t("lab.playback.label")}
        className="hidden items-center gap-0.5 border border-border bg-surface p-[3px] md:flex"
      >
        {playback && (
          <Tip name={t("lab.playback.reset")} does={t("lab.tip.reset")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("lab.playback.reset")}
              onClick={playback.onReset}
            >
              <RotateCcwIcon />
            </Button>
          </Tip>
        )}
        {playback?.tools}
        <Tip name={t("lab.playback.stepBack")} does={t("lab.tip.stepBack")}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("lab.playback.stepBack")}
            disabled={!back}
            onClick={() => back && void handle.dispatch({ type: "go-to-step", step: back })}
          >
            <SkipBackIcon />
          </Button>
        </Tip>
        {clock && (
          <>
            <Tip
              name={clock.playing ? t("lab.playback.pause") : t("lab.playback.play")}
              does={clock.playing ? t("lab.tip.pause") : t("lab.tip.play")}
            >
              <Button
                size="icon"
                aria-label={clock.playing ? t("lab.playback.pause") : t("lab.playback.play")}
                className="bg-foreground text-background hover:bg-soft"
                onClick={() => clock.setPlaying((p) => !p)}
              >
                {clock.playing ? (
                  <PauseIcon fill="currentColor" />
                ) : (
                  <PlayIcon fill="currentColor" />
                )}
              </Button>
            </Tip>
            <Tip name={t("lab.playback.speed", { speed: clock.speed })} does={t("lab.tip.speed")}>
              <Button
                variant="ghost"
                aria-label={t("lab.playback.speed", { speed: clock.speed })}
                className="font-mono"
                onClick={clock.nextSpeed}
              >
                {clock.speed}×
              </Button>
            </Tip>
          </>
        )}
      </div>
      <span className="hidden flex-1 md:block" />
      {lessonButton}
      <HelpLevelSelect handle={handle} />
      {state.mode !== "exam" && <UncertaintySwitch on={uncertain} onChange={setUncertain} />}
      <SoundMenu audio={audio} countAlong={countAlong} />
      <AssistMenu handle={handle} />
      <HelpMenu
        onHint={onHint}
        coachOn={coachIsOn(state)}
        place="header"
        fixHref={`/lab/${experimentId}/fix`}
        {...(onTour ? { onTour } : {})}
        {...(onStepTour ? { onStepTour, stepName: t(`lab.steps.${state.step}`) } : {})}
      />
      {/* What if: offline and signed out too, never in an exam. On a wide screen it is in the
          rail, so the header keeps to one row. */}
      {onWhatIf && state.mode !== "exam" && (
        <Button variant="outline" className="h-11 md:hidden" onClick={onWhatIf}>
          {t("lab.whatIf.open")}
        </Button>
      )}
      <ShareLink experimentId={experimentId} />
      {onSnapshot && (
        <>
          <Tip name={t("lab.snapshot.label")} does={t("lab.tip.snapshot")} keys="C">
            <Button
              data-tour="camera"
              aria-label={t("lab.snapshot.label")}
              aria-keyshortcuts="C"
              className="h-9 gap-2 px-3 font-semibold"
              onClick={onSnapshot}
            >
              <CameraIcon aria-hidden />
              <span className="hidden min-[1440px]:inline">{t("lab.snapshot.take")}</span>
            </Button>
          </Tip>
          {/* The rail holds the notebook on a wide screen; the phone has it here. */}
          <Link
            href={`/lab/${experimentId}/notebook`}
            aria-label={t("lab.rail.notebook")}
            className="flex size-11 items-center justify-center border border-input bg-surface md:hidden"
          >
            <BookOpenIcon className="size-5" aria-hidden />
          </Link>
        </>
      )}
    </header>
  );
});

/** The tour's five stops (Tour board): the bench, the coach, the steps, the camera and Help. */
function tourStopsFor(experimentId: string): TourStop[] {
  void experimentId;
  return [
    {
      target: '[data-tour="bench"]',
      title: t("lab.tour.bench.title"),
      text: t("lab.tour.bench.text"),
    },
    {
      target: '[data-tour="coach"]',
      title: t("lab.tour.coach.title"),
      text: t("lab.tour.coach.text"),
    },
    {
      target: 'nav[aria-label="' + t("lab.steps.label") + '"]',
      title: t("lab.tour.steps.title"),
      text: t("lab.tour.steps.text"),
    },
    {
      target: '[data-tour="camera"]',
      title: t("lab.tour.camera.title"),
      text: t("lab.tour.camera.text"),
    },
    {
      target: '[data-tour="help"]',
      title: t("lab.tour.help.title"),
      text: t("lab.tour.help.text"),
    },
  ];
}
