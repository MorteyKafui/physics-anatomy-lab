"use client";

import type { Finding, Skill } from "@pa/analysis";
import {
  answersProjection,
  coach,
  coachIsOn,
  helpLevelFor,
  replay,
  type Advice,
  type CoachState,
  type Json,
  type NewEvent,
  type Step,
} from "@pa/engine";
import { hasMessage } from "@pa/i18n";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { benchSound, type BENCH_SOUNDS } from "./bench-sounds";
import { LabelsButton } from "./bench-tools";
import { countTries } from "./coach-tries";
import { useDeviceFlag } from "./drills/use-device-flag";
import { BenchNote, BenchNotes, FindingCard } from "./guide-parts";
import { nextStepOf } from "./lab-steps";
import { lessonStep } from "./lesson-progress";
import { useTable } from "./table-builder";
import { useAttempt } from "./use-attempt";
import { useAudio } from "./use-audio";
import { useLabSnapshots } from "./use-lab-snapshots";
import { useUncertainties } from "./use-uncertainties";

type Benches = typeof BENCH_SOUNDS;
/** What a bench makes of a command: what happened, or why it will not. */
type Decided = { ok: true; events: readonly NewEvent[] } | { ok: false; reason: string };

/** The help level for each skill, as the lab asks it: does the lab do it, and does it mark it? */
export function levelsOf(state: CoachState) {
  const on = coachIsOn(state);
  const auto = (skill: Skill) => on && helpLevelFor(state, skill) === "auto";
  const marks = (skill: Skill) => on && helpLevelFor(state, skill) !== "on-my-own";
  return {
    apparatusAuto: auto("apparatus"),
    measureAuto: auto("measurement"),
    measureMarks: marks("measurement"),
    tableAssist: auto("tabulation"),
    tableMarks: marks("tabulation"),
    graphAssist: auto("graph"),
    graphMarks: marks("graph"),
    analysisAssist: auto("analysis"),
    analysisMarks: marks("analysis"),
  };
}

/**
 * What every experiment's lab does the same way: the attempt, the coach and the tries at each
 * mistake, finishing a step, recording a reading, the skill drill, the snapshots and the frame's
 * settings. A lab keeps only its own bench, its own steps and its own physics. `plot` is the graph
 * the experiment asks for; `onBench` are the mistakes the coach speaks of beside the bench.
 */
export function useLab<E extends keyof Benches>(
  id: E,
  plot: { readonly x: string; readonly y: string },
  onBench: readonly string[],
) {
  const handle = useAttempt(id);
  // Snapshots: the camera and C, and one for the notebook as each step is first finished.
  const snaps = useLabSnapshots(handle, plot);
  const [uncertain, setUncertain] = useUncertainties();
  const audio = useAudio();
  const [refusal, setRefusal] = useState<string>();
  const [advice, setAdvice] = useState<Advice[]>([]);
  const [checked, setChecked] = useState<string>();
  const [labels, setLabels] = useState(false);
  const [tries, setTries] = useState<Record<string, number>>({});
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<string>();
  // Done or skipped once on this device, the drill is not offered again (as in the pendulum).
  const [drillDone, markDrillDone] = useDeviceFlag(`drill:lab:${id}`);

  const results = useTable(handle);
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
  // A finding about a row says which one, by its number in the table as the student sees it.
  const rowOf = useCallback(
    (f: { rows?: readonly string[] }) => {
      const i = results.table.rows.findIndex((r) => r.id === f.rows?.[0]);
      return i >= 0 ? i + 1 : "";
    },
    [results.table],
  );

  /** Do what the bench decided, with its sound, or say why it will not. */
  const act = async (
    command: { type: keyof Benches[E] },
    d: Decided,
    refused: (reason: string) => string,
  ) => {
    if (!d.ok) {
      setRefusal(refused(d.reason));
      return false;
    }
    setRefusal(undefined);
    audio.sound(benchSound(id, command));
    await handle?.record(d.events);
    return true;
  };
  /** What several actions came to (the coach's fixes, reset), as one. */
  const actAll = async (events: readonly NewEvent[], sound: Parameters<typeof audio.sound>[0]) => {
    setRefusal(undefined);
    if (!events.length) return;
    audio.sound(sound);
    await handle?.record(events);
  };
  /** The coach falls quiet: what it said is done with, or the bench is starting again. */
  const hush = () => {
    setAdvice([]);
    setShow(false);
  };

  const finishStep = async (open: readonly Finding[] = [], labs: readonly Finding[] = []) => {
    if (!handle) return;
    const next = nextStepOf(handle.attempt.mode, handle.state.step);
    const snapshotThisStep = snaps.finishing();
    // What the lesson details tick from: the step, and any mistake still open as it is finished.
    await handle.dispatch({ type: "complete-step" }, [lessonStep(handle.state.step, open, labs)]);
    if (next) await handle.dispatch({ type: "go-to-step", step: next });
    hush();
    setRefusal(undefined);
    await snapshotThisStep();
  };
  /** Finish a step, first letting the coach act once on what the step's checks found. */
  const finishChecked = async (
    findings: readonly Finding[],
    signature: string,
    labs: readonly Finding[] = [],
  ) => {
    if (!handle) return;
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
  const recordReading = async (data: Json) => {
    // Recorded at Measure with a fresh id, so the step machine has no reason to refuse it.
    await handle?.dispatch({
      type: "record-reading",
      id: `reading-${globalThis.crypto.randomUUID().slice(0, 8)}`,
      data,
    });
  };

  const drill = `${id}.drill`;
  /**
   * The skill drill comes before the first reading, unless done or skipped already, or in an exam.
   */
  const drillDue = (readings: readonly unknown[]) =>
    handle?.state.step === "measure" &&
    handle.state.mode !== "exam" &&
    readings.length === 0 &&
    drillDone === false &&
    !handle.events.some((e) => e.kind === drill);
  const finishDrill = () => {
    markDrillDone();
    void handle?.record([{ kind: drill, data: { done: true } }]);
  };

  const card = (
    f: Pick<Finding, "key" | "params"> & { rows?: readonly string[] },
    demonstrate = true,
  ) => <FindingCard key={f.key} finding={f} row={rowOf(f)} demonstrate={demonstrate} />;
  const cards = (which: readonly Advice[]) =>
    which.map((a) => card(a.finding, a.level === "demonstrate"));
  const benchAdvice = advice.filter((a) => onBench.includes(a.finding.rule));

  /**
   * The coach on a wrong move, at the top of the guide, beside the bench, and what the bench
   * refused. `own` is what the experiment adds to a note.
   */
  const benchNotes = (
    fix: (rule: string) => Promise<void>,
    own: (rule: string) => { before?: ReactNode; after?: ReactNode } = () => ({}),
  ) => (
    <>
      {benchAdvice.length > 0 && (
        <BenchNotes>
          {benchAdvice.map((a) => (
            <BenchNote
              key={a.finding.rule}
              advice={a}
              tries={tries}
              shown={show}
              onShow={() => setShow(true)}
              onFix={() => void fix(a.finding.rule)}
              {...own(a.finding.rule)}
            />
          ))}
        </BenchNotes>
      )}
      {refusal && (
        <p
          role="alert"
          className="w-full max-w-[760px] border border-warn bg-warn-wash p-3 text-sm"
        >
          {refusal}
        </p>
      )}
    </>
  );

  return {
    handle,
    results,
    answers,
    uncertain,
    audio,
    refusal,
    setRefusal,
    advice,
    setAdvice,
    checked,
    labels,
    tries,
    show,
    setShow,
    status,
    setStatus,
    tools,
    consult,
    act,
    actAll,
    hush,
    finishStep,
    finishChecked,
    recordReading,
    drillDue,
    finishDrill,
    card,
    cards,
    benchAdvice,
    /** The coach's cards about anything but the bench. */
    adviceCards: cards(advice.filter((a) => !benchAdvice.includes(a))),
    benchNotes,
    /** What the lab's frame needs from here (LabFrame). */
    frame: {
      experimentId: id,
      labels,
      setLabels,
      snapshot: snaps.snapshot,
      snapshotsTaken: snaps.taken,
      audio,
      uncertain,
      setUncertain,
      advice,
      rowOf,
    },
  };
}

export type Lab = ReturnType<typeof useLab>;

/**
 * The words for Build on (measuring, the coach's findings) load at Predict, not on the first
 * visit (the lab's JavaScript budget); from Build on the lab waits for them, so no key shows.
 * `first` is one of them, by which the lab knows it has them.
 */
export function useLaterWords(
  step: Step | undefined,
  first: string,
  load: () => Promise<unknown>,
): boolean {
  const [later, setLater] = useState(() => hasMessage(first));
  const pastIntroduction = step !== undefined && step !== "introduction";
  useEffect(() => {
    if (pastIntroduction && !later) void load().then(() => setLater(true));
  }, [pastIntroduction, later, load]);
  return later;
}

/** The time, four times a second while `ticking`, and at once on coming back to it. */
export function useNow(ticking: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ticking) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 250);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [ticking]);
  return now;
}
