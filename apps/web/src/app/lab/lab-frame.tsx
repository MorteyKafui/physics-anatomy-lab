"use client";

import {
  decideExam,
  EMPTY_EXAM,
  examProjection,
  frontier,
  replay,
  STEPS,
  type Advice,
  type Step,
} from "@pa/engine";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button, buttonVariants } from "@pa/ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@pa/ui/components/tabs";
import { Tip } from "@pa/ui/components/tip";
import {
  CameraIcon,
  PanelRightCloseIcon,
  PanelRightOpenIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  TimerIcon,
  Volume2Icon,
} from "@pa/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { TourStop } from "@pa/ui/components/tour";

import { useDeviceFlag } from "./drills/use-device-flag";
import {
  ExperimentShelf,
  LabSettings,
  LiveTileRow,
  PracticalWhatIf,
  ScenarioBar,
  StartPicker,
  Tour,
  WhatChanged,
} from "./lazy-panels";
import { inWhatIf, shownNeighbour, shownSteps, stepFromLink } from "./lab-steps";
import { ExperimentName } from "./lab-switch";
import { Rail, StepBar } from "./parts";
import type { LiveReadings } from "@pa/experiments/live-tiles";
import type { BenchLabels } from "@pa/experiments/bench-labels";

import { BenchOverlay, BenchTools } from "./bench-overlay";
import { DOCKED } from "./bench-tools";

import { GuidePlace } from "./guide-slot";
import { HelpMenu } from "./help-menu";
import { LoaderOf } from "./loader-of";
import { hasStepTour, loadStepTour } from "./step-tours";
import { useIntroduction, type LoadIntroduction } from "./introduction/use-introduction";
import { SittingNow } from "./exam/sitting-now";
import { useExamPaper, type LoadPaper } from "./exam/use-paper";
import type { FrameStep } from "./introduction/types";
import { useNotes, type LoadNotes } from "./notes/use-notes";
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
 * The bench's playback, for a practical whose bench runs on a bench clock: reset the step and
 * pause. `tools` are the practical's own
 * toggles in the same toolbar (Labels, the magnifier).
 */
export type FramePlayback = {
  /** A practical whose bench has no clock (Ohm's law) leaves out pause. */
  clock?: Pick<BenchClock, "playing" | "setPlaying">;
  onReset: () => void;
  tools?: ReactNode;
};

/** The rail's windows, fetched as someone reaches for them. */
const WARM = {
  shelf: ExperimentShelf.warm,
  settings: LabSettings.warm,
  whatIf: PracticalWhatIf.warm,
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
  playback: benchPlayback,
  snapshot,
  snapshotsTaken,
  onWhatIf,
  banner,
  overlay,
  stepOpen,
  review,
  introduction,
  notes,
  examPaper,
  countAlong = false,
  live,
  liveSetting,
  benchLabels,
  topic,
  labels,
  setLabels,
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
  /** The bench's playback (reset, pause) and the practical's own toggles. */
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
  /**
   * Loads the experiment's Introduction (introduction/types.ts). The frame draws it, the same way
   * for every experiment, so a new one gives its question, its bench and its words.
   */
  introduction: LoadIntroduction;
  /** Loads the experiment's own part of Your notes (notes/types.ts), drawn by the frame too. */
  notes: LoadNotes;
  /** Loads the experiment's exam paper (exam/paper.ts), shown and answered while an exam is sat. */
  examPaper: LoadPaper;
  /** Whether the sound menu offers the count-along. */
  countAlong?: boolean;
  /** The student's own readings for the live tiles and What changed (LiveTiles board). */
  live?: LiveReadings;
  /** The quantity the student sets, as it is on the bench now, in the first tile's unit. */
  liveSetting?: number;
  /**
   * Loads the experiment's right and wrong labels and Tricky steps (GoodBadLabels board): @pa/experiments/bench-labels-<practical>, loaded after the bench.
   */
  benchLabels?: () => Promise<BenchLabels>;
  /** The experiment's topic, for its colour. */
  topic: string;
  /** Whether the parts on the bench are lettered, and the switch for it in the settings. */
  labels: boolean;
  setLabels: (on: boolean) => void;
}) {
  const router = useRouter();
  const state = handle.state;
  const [tab, setTab] = useState("instructions");
  const showHint = useCallback(() => setTab("tips"), []);
  const examMode = handle.attempt.mode === "exam";
  // At the Introduction and at Your notes the frame draws the stage and the guide itself.
  const intro = useIntroduction(handle, introduction);
  const ownNotes = useNotes(handle, notes);
  // In an exam the question stands beside the bench, and the last step is the answer sheet: open
  // at any time, whatever step the bench is at (ADR 0060).
  const sitting = useExamPaper(examPaper, examMode);
  const [questionOpen, setQuestionOpen] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 80rem)").matches,
  );
  const [answering, setAnswering] = useState(false);
  const atAnswers = examMode && (answering || state.step === "report");
  const scriptIn = useMemo(
    () =>
      examMode && replay(examProjection, handle.attempt, handle.events).handedInAt !== undefined,
    [examMode, handle.attempt, handle.events],
  );
  const answers: FrameStep | undefined = !atAnswers
    ? undefined
    : sitting
      ? {
          main: <sitting.ui.ExamAnswers paper={sitting.paper} handle={handle} closed={scriptIn} />,
          guide: <sitting.ui.AnswersGuide closed={scriptIn} />,
          line: "",
        }
      : {
          main: <div className="min-h-[60vw] flex-1 bg-background md:min-h-0" />,
          guide: null,
          line: "",
          loading: true,
        };
  const framed = answers ?? intro ?? ownNotes;
  const playback = framed ? intro?.playback : benchPlayback;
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

  // The spoken coach: each step's instructions as the student arrives, and on turning sound on.
  const { say, read } = audio;
  const soundOn = audio.settings.on;
  const step = state.step;
  const line = framed ? framed.line : spokenStep(step);
  // Said once per step, and once for each part of the Introduction.
  const lineOnce = framed ? framed.line : step;
  useEffect(() => {
    if (soundOn && line) say(line, "step");
    // A new line for the same step (a reading taken) is not said again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineOnce, soundOn, say]);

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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shelfOpen, setShelfOpen] = useState(false);
  // Each window loads the first time it is opened, and stays, so it can close as it opened.
  const [settingsUsed, setSettingsUsed] = useState(false);
  const [shelfUsed, setShelfUsed] = useState(false);
  const openSettings = useCallback(() => {
    setSettingsUsed(true);
    setSettingsOpen(true);
  }, []);
  const openShelf = useCallback(() => {
    setShelfUsed(true);
    setShelfOpen(true);
  }, []);
  // The guide beside the bench can be put away on a wide screen, to give the bench all of it.
  const [guide, setGuide] = useState(true);
  const toggleGuide = useCallback(() => setGuide((g) => !g), []);
  const openTour = useCallback(() => {
    setGuide(true);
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
    setGuide(true);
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
        onTour={openTour}
        fixHref={`/lab/${experimentId}/fix`}
        {...(stepTourOn
          ? { onStepTour: openStepTour, stepName: t(`lab.steps.${state.step}`) }
          : {})}
      />
    ),
    [showHint, examMode, openTour, stepTourOn, openStepTour, state.step, experimentId],
  );
  const steps = useMemo(() => shownSteps(handle.attempt.mode), [handle.attempt.mode]);
  const stepName = useCallback(
    (s: Step) => (examMode && s === "report" ? t("exam.part.part-b") : t(`lab.steps.${s}`)),
    [examMode],
  );
  // The step the strip marks: in an exam the answer sheet is one, whatever the bench is at.
  const shownStep = atAnswers ? "report" : step;
  // Where the graph and the table write their part of the guide (guide-slot.tsx).
  const [guideAt, setGuideAt] = useState<HTMLElement | null>(null);
  const guidePlace = useMemo(() => ({ at: guideAt, hold: setGuideAt }), [guideAt]);

  // Right and wrong on the bench and the Tricky steps (GoodBadLabels board): loaded once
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
  const stepLabels = (!examMode && labelled?.data.labels[state.step]) || undefined;
  const pins = useMemo(
    () =>
      labelled && stepLabels && labelsOn ? (
        <labelled.ui.BenchPins labels={stepLabels} />
      ) : undefined,
    [labelled, stepLabels, labelsOn],
  );
  // The bench's own tools, docked with the zoom in the corner of the stage: pause where something
  // moves, reset, and the experiment's own toggles.
  const clock = playback?.clock;
  const { onReset, tools } = playback ?? {};
  const { playing, setPlaying } = clock ?? {};
  const dock = useMemo(
    () =>
      onReset ? (
        <div role="toolbar" aria-label={t("lab.playback.label")} className="mr-auto flex gap-1">
          {setPlaying && (
            <Tip
              side="top"
              keys="P"
              name={playing ? t("lab.playback.pause") : t("lab.playback.play")}
              does={playing ? t("lab.tip.pause") : t("lab.tip.play")}
            >
              <Button
                variant="outline"
                size="icon"
                className={DOCKED}
                aria-label={playing ? t("lab.playback.pause") : t("lab.playback.play")}
                aria-keyshortcuts="P"
                onClick={() => setPlaying((on) => !on)}
              >
                {playing ? <PauseIcon fill="currentColor" /> : <PlayIcon fill="currentColor" />}
              </Button>
            </Tip>
          )}
          <Tip side="top" name={t("lab.playback.reset")} does={t("lab.tip.reset")}>
            <Button
              variant="outline"
              size="icon"
              className={DOCKED}
              aria-label={t("lab.playback.reset")}
              onClick={onReset}
            >
              <RotateCcwIcon />
            </Button>
          </Tip>
          {tools}
        </div>
      ) : undefined,
    [playing, setPlaying, onReset, tools],
  );
  // P pauses the bench or lets it run on, anywhere outside a form field.
  useEffect(() => {
    if (!setPlaying) return;
    const onKey = (e: KeyboardEvent) => {
      if (inField(e) || e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() !== "p") return;
      e.preventDefault();
      setPlaying((on) => !on);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPlaying]);
  const toggleLabels = useCallback(() => setLabelsOn((on) => !on), []);
  const defaultOpen = useCallback(
    (s: Step) =>
      STEPS.indexOf(s) <= STEPS.indexOf(frontier(state)) && inWhatIf(handle.attempt.mode, s),
    [state, handle.attempt.mode],
  );
  const goToStep = useCallback(
    (s: Step) => {
      if (examMode && s === "report") return setAnswering(true);
      setAnswering(false);
      void handle.dispatch({ type: "go-to-step", step: s });
    },
    [handle, examMode],
  );
  // ← and → move between the steps the strip lets the student open (StepCamera board), anywhere
  // but a box they are typing in or a control that takes the arrows itself.
  const stepsOpen = stepOpen ?? defaultOpen;
  const isOpen = useCallback(
    (s: Step) => (examMode && s === "report") || stepsOpen(s),
    [examMode, stepsOpen],
  );
  // A link can ask for a step, "?step=measure" (the revision sheet's "See it"). The lab goes there
  // if the student has reached it, and says so if not. It never moves an exam or a what-if run: in
  // a what-if it says how to get back to practice. The frame is drawn only in the browser, once
  // the attempt is open. Asked once: the address is then the lab's own.
  const [asked] = useState(() =>
    examMode || typeof window === "undefined" ? undefined : stepFromLink(window.location.search),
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
      const to = shownNeighbour(shownStep, by, handle.attempt.mode);
      if (!to || !isOpen(to)) return;
      e.preventDefault();
      goToStep(to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shownStep, isOpen, goToStep, handle.attempt.mode]);

  return (
    <LoaderOf.Provider value={experimentId}>
      <BenchTools.Provider value={dock}>
        <BenchOverlay.Provider value={pins}>
          <GuidePlace.Provider value={guidePlace}>
            <SittingNow.Provider value={examMode}>
              {overlay}
              {whatIf.used && (
                <PracticalWhatIf
                  experiment={experimentId}
                  open={whatIf.open}
                  onOpenChange={(open) => setWhatIf((w) => ({ ...w, open }))}
                />
              )}
              {settingsUsed && (
                <LabSettings
                  open={settingsOpen}
                  onOpenChange={setSettingsOpen}
                  experimentId={experimentId}
                  handle={handle}
                  audio={audio}
                  countAlong={countAlong}
                  uncertain={uncertain}
                  setUncertain={setUncertain}
                  labels={labels}
                  setLabels={setLabels}
                />
              )}
              {shelfUsed && (
                <ExperimentShelf
                  current={experimentId}
                  open={shelfOpen}
                  onOpenChange={setShelfOpen}
                />
              )}
              <div
                data-print-title={t(`experiments.${experimentId}.title` as MessageKey)}
                className="flex min-h-dvh flex-col bg-background text-foreground md:h-dvh md:flex-row"
              >
                <Rail
                  experimentId={experimentId}
                  help={railHelp}
                  onShelf={openShelf}
                  shelfOpen={shelfOpen}
                  onSettings={openSettings}
                  settingsOpen={settingsOpen}
                  warm={WARM}
                  {...(examMode || !whatIfOpen ? {} : { onWhatIf: whatIfOpen })}
                />
                <main className="flex min-h-0 min-w-0 flex-1 flex-col">
                  <header className="flex flex-wrap items-stretch border-b border-border bg-[var(--pa-ink-900)] md:h-14 md:flex-nowrap upright:h-auto upright:flex-wrap upright:justify-between">
                    <ExperimentName
                      current={experimentId}
                      topic={topic}
                      step={shownStep}
                      stepName={stepName(shownStep)}
                      mode={handle.attempt.mode}
                      open={shelfOpen}
                      onOpen={openShelf}
                    />
                    <StepBar
                      steps={steps}
                      current={shownStep}
                      name={stepName}
                      completed={state.completed}
                      open={isOpen}
                      onGo={goToStep}
                      review={reviewLink}
                    />
                    <BarTools
                      experimentId={experimentId}
                      exam={examMode}
                      onSnapshot={takeSnapshot}
                      guide={guide}
                      onGuide={toggleGuide}
                    />
                  </header>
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
                  {examMode &&
                    examNow.startedAt !== undefined &&
                    examNow.handedInAt === undefined &&
                    (sitting ? (
                      <sitting.ui.ExamBar
                        startedAt={examNow.startedAt}
                        onHandIn={(auto) => void handIn(auto)}
                        question={questionOpen}
                        onQuestion={() => setQuestionOpen((q) => !q)}
                      />
                    ) : (
                      <div className="h-[60px] shrink-0 border-b border-border bg-surface" />
                    ))}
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
                  {/* On an upright tablet the guide is under the bench, so the bench is whole. */}
                  <div className="flex min-h-0 flex-1 flex-col md:flex-row upright:flex-col">
                    {examMode && questionOpen && !scriptIn && (
                      <section
                        id="exam-question"
                        // It scrolls on a short screen, so the keyboard can reach it too.
                        tabIndex={0}
                        data-theme="site"
                        aria-label={t("lab.exam.question")}
                        className="relative flex shrink-0 flex-col gap-4 border-border bg-surface px-5 py-5 text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-md:border-b md:w-[320px] md:overflow-y-auto upright:max-h-[25dvh] upright:w-full upright:border-b 2xl:w-[380px] 2xl:px-6"
                      >
                        {sitting && <sitting.ui.Question paper={sitting.paper} />}
                      </section>
                    )}
                    <div
                      data-tour="bench"
                      className="@container relative flex min-w-0 flex-col md:min-h-0 md:flex-1 md:flex-row"
                    >
                      {framed ? framed.main : main}
                      {audio.settings.on && audio.caption && (
                        // What the coach is saying, for anyone who cannot hear it: on the stage, at its
                        // foot, and only while sound is on.
                        <p
                          role="status"
                          aria-label={t("lab.audio.caption")}
                          className="m-0 border border-border bg-background/90 px-4 py-2.5 text-sm md:pointer-events-none md:absolute md:bottom-4 md:left-4 md:z-10 md:max-w-[min(520px,calc(100%-24rem))]"
                        >
                          {audio.caption}
                        </p>
                      )}
                    </div>
                    <aside
                      data-tour="coach"
                      aria-label={t("lab.coach.label")}
                      hidden={!guide}
                      className={cn(
                        // Its hidden labels are placed inside it, so they scroll with it: placed on the
                        // page, one below the screen gave the page a scrollbar of its own.
                        "relative min-w-0 border-border bg-surface md:w-[380px] md:shrink-0 md:overflow-y-auto md:border-l",
                        "upright:h-[42dvh] upright:w-full upright:border-t upright:border-l-0",
                        // On a phone the guide is under the stage: shown before the stage has its size,
                        // it would jump down the page as someone pressed it.
                        framed?.loading && "max-md:hidden",
                      )}
                    >
                      {!examMode && tourSeen === false && !touring && (
                        <div
                          role="region"
                          aria-label={t("lab.tour.offerLabel")}
                          className="flex flex-wrap items-center gap-3 border-b border-border bg-accent-wash px-5 py-3 text-sm"
                        >
                          <span className="w-full">{t("lab.tour.offer")}</span>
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
                          className="flex flex-wrap items-center gap-3 border-b border-border bg-accent-wash px-5 py-3 text-sm"
                        >
                          <span className="w-full">
                            {t("lab.tour.stepOffer", { step: t(`lab.steps.${state.step}`) })}
                          </span>
                          <Button size="sm" onClick={openStepTour}>
                            {t("lab.tour.showMe")}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={markStepSeen}>
                            {t("lab.tour.notNow")}
                          </Button>
                        </div>
                      )}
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

                        <TabsContent
                          data-focus-home
                          value="instructions"
                          className="flex flex-col gap-3.5 p-5"
                        >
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
                          {framed ? framed.guide : instructions}
                          {showLive && (
                            <LiveTileRow
                              experiment={experimentId}
                              live={live}
                              {...(liveSetting === undefined ? {} : { setting: liveSetting })}
                            />
                          )}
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
                            <TabsContent
                              data-focus-home
                              value="explanation"
                              className="flex flex-col gap-3.5 p-5"
                            >
                              {explanation}
                            </TabsContent>
                            <TabsContent
                              data-focus-home
                              value="tips"
                              className="flex flex-col gap-3 p-5"
                            >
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
                    className={cn(
                      "pointer-events-none fixed right-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2",
                      // On the stage, above its tools: over the guide it hid the button to press next.
                      guide
                        ? "md:right-[396px] md:bottom-16 upright:right-4 upright:bottom-[calc(42dvh+4rem)]"
                        : "md:bottom-16",
                    )}
                  >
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
                </main>
              </div>
            </SittingNow.Provider>
          </GuidePlace.Provider>
        </BenchOverlay.Provider>
      </BenchTools.Provider>
    </LoaderOf.Provider>
  );
}

const tool =
  "flex min-w-13 items-center justify-center gap-2 px-3 text-sm font-medium text-soft transition-colors hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-md:h-14";

/** The end of the top bar: exam mode, the camera, and putting the guide away. */
const BarTools = memo(function BarTools({
  experimentId,
  exam,
  onSnapshot,
  guide,
  onGuide,
}: {
  experimentId: string;
  /** Sitting the exam already: nothing to offer. */
  exam: boolean;
  onSnapshot: (() => void) | undefined;
  guide: boolean;
  onGuide: () => void;
}) {
  const guideName = guide ? t("lab.guide.hide") : t("lab.guide.show");
  return (
    <div className="flex shrink-0 items-stretch md:border-l md:border-border">
      {!exam && (
        <Tip name={t("lab.exam.open")} does={t("lab.tip.exam")}>
          <Link
            prefetch={false}
            href={`/lab/${experimentId}/exam`}
            aria-label={t("lab.exam.open")}
            className={tool}
          >
            <TimerIcon className="size-5" aria-hidden />
            <span className="hidden min-[1400px]:inline">{t("lab.exam.open")}</span>
          </Link>
        </Tip>
      )}
      {onSnapshot && (
        <Tip name={t("lab.snapshot.label")} does={t("lab.tip.snapshot")} keys="C">
          <button
            type="button"
            data-tour="camera"
            aria-label={t("lab.snapshot.label")}
            aria-keyshortcuts="C"
            className={tool}
            onClick={onSnapshot}
          >
            <CameraIcon className="size-5" aria-hidden />
          </button>
        </Tip>
      )}
      <Tip name={guideName} does={guide ? t("lab.tip.hideGuide") : t("lab.tip.showGuide")}>
        <button
          type="button"
          aria-label={guideName}
          className={cn(tool, "max-md:hidden")}
          onClick={onGuide}
        >
          {guide ? (
            <PanelRightCloseIcon className="size-5" aria-hidden />
          ) : (
            <PanelRightOpenIcon className="size-5" aria-hidden />
          )}
        </button>
      </Tip>
    </div>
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
