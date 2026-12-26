"use client";

import {
  coachProjection,
  createIndexedDbStore,
  decide,
  decideExam,
  EMPTY_EXAM,
  newDeviceId,
  redoEvents,
  replay,
  STEPS,
  type Attempt,
  type CoachState,
  type Command,
  type EventStore,
  type LabEvent,
  type NewEvent,
  type Refusal,
  type Step,
} from "@pa/engine";
import { currentVersion, opensToday, upgradeEvents } from "@pa/experiments/versions";
import { newSeed } from "@pa/instruments";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { pastHidden } from "./lab-steps";

/** Per-device conveniences only (AGENTS.md): which attempt to reopen, and this device's id. */
function remembered(key: string, make?: () => string): string | undefined {
  try {
    const found = window.localStorage.getItem(key);
    if (found || !make) return found ?? undefined;
    const value = make();
    window.localStorage.setItem(key, value);
    return value;
  } catch {
    return make?.();
  }
}

function remember(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private window): the attempt still works, it just is not reopened.
  }
}

function forget(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage blocked: nothing was remembered either.
  }
}

/*
 * One store for the page's lifetime, and one opening per experiment. React may mount the screen
 * twice in development; sharing these means the second mount reuses the first's work instead of
 * closing the database under it or starting a second attempt. Only which attempt to open is
 * shared: its events are read afresh on every mount, so moving from the lab to the notebook or the
 * report never shows the events as they were when the lab first opened.
 */
let sharedStore: EventStore | undefined;
const openings = new Map<string, Promise<Attempt>>();

function store(): EventStore {
  sharedStore ??= createIndexedDbStore({ device: remembered("pa:device", newDeviceId)! });
  return sharedStore;
}

/** The events that carry an attempt one move on past a step its lab leaves out (lab-steps.ts). */
function pastHiddenEvents(attempt: Attempt, events: readonly LabEvent[]) {
  const state = replay(coachProjection, attempt, events);
  const command = pastHidden(state);
  if (!command) return undefined;
  const decision = decide(state, command);
  return decision.ok ? decision.events : undefined;
}

/** Save the events that carry an attempt past the steps its lab leaves out; all its events after. */
async function carryPastHidden(attempt: Attempt, events: readonly LabEvent[]) {
  let all = [...events];
  for (let guard = 0; guard < 2 * STEPS.length; guard++) {
    const news = pastHiddenEvents(attempt, all);
    if (!news) break;
    all = [...all, ...(await store().append(attempt.id, news))];
  }
  return all;
}

/** A new attempt, made with today's version of its experiment. */
const newAttempt = (spec: Omit<Parameters<EventStore["createAttempt"]>[0], "experimentVersion">) =>
  store().createAttempt({ ...spec, experimentVersion: currentVersion(spec.experimentId) });

/** An attempt's events, as today's version of its experiment records them (ADR 0075). */
const eventsOf = async (attempt: Attempt) =>
  upgradeEvents(attempt, await store().events(attempt.id));

/**
 * Whether today's version can open an attempt. One it cannot is left as it is on the device: opened
 * here, its results could change without a word.
 */
const opens = (attempt: Attempt) =>
  opensToday(attempt.experimentVersion, currentVersion(attempt.experimentId));

/** The attempts at an experiment on this device that today's version opens. */
const attemptsAt = async (experimentId: string) =>
  (await store().listAttempts({ experimentId })).filter(opens);

async function openAttempt(experimentId: string) {
  let opening = openings.get(experimentId);
  if (!opening) {
    opening = (async () => {
      const key = `pa:attempt:${experimentId}`;
      const previous = remembered(key);
      let attempt = previous ? await store().getAttempt(previous) : undefined;
      if (!attempt || !opens(attempt)) {
        attempt = await newAttempt({ experimentId, mode: "guided", seed: newSeed() });
        remember(key, attempt.id);
      }
      // A new attempt starts on Introduction: where a lab leaves steps out, it opens on its first
      // step instead. Done once per opening, so a second mount does not record it twice.
      await carryPastHidden(attempt, await eventsOf(attempt));
      return attempt;
    })();
    openings.set(experimentId, opening);
  }
  const attempt = await opening;
  return { attempt, events: await eventsOf(attempt) };
}

/** Every run of an experiment on this device, oldest first, with its events. */
export async function listRuns(experimentId: string) {
  const attempts = await attemptsAt(experimentId);
  const runs = await Promise.all(
    [...attempts]
      .sort((a, b) => a.createdAt - b.createdAt)
      .map(async (attempt) => ({ attempt, events: await eventsOf(attempt) })),
  );
  return runs;
}

/** The run this device opens in the lab for an experiment. */
export const currentRunId = (experimentId: string) => remembered(`pa:attempt:${experimentId}`);

/** Save events in any run on this device (the review records "feedback read" in its own run). */
export const appendTo = (attemptId: string, events: readonly NewEvent[]) =>
  store().append(attemptId, events);

/**
 * Redo a run from a step: a new attempt with the same seed (the same apparatus) that keeps the
 * earlier run's work before that step. The lab opens it from now on; the earlier run is kept.
 */
export async function startRun(source: Attempt, events: readonly LabEvent[], from: Step) {
  const news = redoEvents(events, from, source.id);
  if (!news) return undefined;
  const attempt = await newAttempt({
    experimentId: source.experimentId,
    mode: source.mode,
    seed: source.seed,
  });
  await store().append(attempt.id, news);
  remember(`pa:attempt:${source.experimentId}`, attempt.id);
  openings.delete(source.experimentId);
  return attempt;
}

/**
 * Start an exam (master plan, "Exam mode"): a new attempt in mode "exam" with its own apparatus,
 * the clock started. The lab opens it from now on; earlier runs are kept.
 */
export async function startExam(experimentId: string) {
  const attempt = await newAttempt({ experimentId, mode: "exam", seed: newSeed() });
  const d = decideExam(attempt.mode, EMPTY_EXAM, { type: "start" });
  if (d.ok) await store().append(attempt.id, d.events);
  remember(`pa:attempt:${experimentId}`, attempt.id);
  openings.delete(experimentId);
  return attempt;
}

/**
 * Open a what-if scenario on the bench (docs/content/ai-tutor-brief.md): a new attempt in mode
 * "what-if" that starts with the given events (the scenario, the bench built, at Measure). The lab
 * opens it from now on; earlier runs are kept. It is not marked and has no report.
 */
export async function startWhatIf(experimentId: string, first: readonly NewEvent[]) {
  const attempt = await newAttempt({ experimentId, mode: "what-if", seed: newSeed() });
  await store().append(attempt.id, first);
  remember(`pa:attempt:${experimentId}`, attempt.id);
  openings.delete(experimentId);
  return attempt;
}

/**
 * Leave an exam or a what-if for practice: the latest run that was neither, or a new one if none.
 */
export async function backToPractice(experimentId: string) {
  const attempts = await attemptsAt(experimentId);
  const practice = [...attempts]
    .filter((a) => a.mode !== "exam" && a.mode !== "what-if")
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  if (practice) remember(`pa:attempt:${experimentId}`, practice.id);
  else forget(`pa:attempt:${experimentId}`);
  openings.delete(experimentId);
}

export interface AttemptHandle {
  attempt: Attempt;
  state: CoachState;
  events: LabEvent[];
  /**
   * Ask the step machine; on acceptance its events are saved. Returns the refusal, if any.
   * `also` are events to keep with it, in the same save and before its own, even if it refuses.
   */
  dispatch(command: Command, also?: readonly NewEvent[]): Promise<Refusal | undefined>;
  /** Save events the coach produced. */
  record(events: readonly NewEvent[]): Promise<void>;
}

/**
 * The current attempt at an experiment on this device: reopened exactly where it was left
 * (the event store), or started fresh. Everything works offline (AGENTS.md rule 5).
 */
export function useAttempt(experimentId: string): AttemptHandle | undefined {
  const [loaded, setLoaded] = useState<{ attempt: Attempt; events: LabEvent[] }>();
  // The events as of the last save, so commands sent one after another see each other.
  const latest = useRef<LabEvent[]>([]);

  useEffect(() => {
    let cancelled = false;
    void openAttempt(experimentId).then((opened) => {
      if (cancelled) return;
      latest.current = opened.events;
      setLoaded(opened);
    });
    return () => {
      cancelled = true;
    };
  }, [experimentId]);

  const save = useCallback(
    async (news: readonly NewEvent[]) => {
      if (!loaded || news.length === 0) return;
      const stored = await store().append(loaded.attempt.id, news);
      latest.current = [...latest.current, ...stored];
      setLoaded((l) => l && { ...l, events: latest.current });
    },
    [loaded],
  );

  // One handle per change of events, so the lab's views of the attempt (the table, the graph,
  // the assembly) are rebuilt only when the attempt changes, never on an animation frame.
  return useMemo(() => {
    if (!loaded) return undefined;
    return {
      attempt: loaded.attempt,
      state: replay(coachProjection, loaded.attempt, loaded.events),
      events: loaded.events,
      async dispatch(command: Command, also: readonly NewEvent[] = []) {
        const decision = decide(replay(coachProjection, loaded.attempt, latest.current), command);
        if (!decision.ok) {
          await save(also);
          return decision.reason;
        }
        await save([...also, ...decision.events]);
        // Finishing the step before one the lab leaves out goes on past it.
        for (let guard = 0; guard < 2 * STEPS.length; guard++) {
          const news = pastHiddenEvents(loaded.attempt, latest.current);
          if (!news) break;
          await save(news);
        }
        return undefined;
      },
      record: (news: readonly NewEvent[]) => save(news),
    } satisfies AttemptHandle;
  }, [loaded, save]);
}
