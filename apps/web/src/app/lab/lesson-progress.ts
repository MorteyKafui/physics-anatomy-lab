import type { Finding } from "@pa/analysis";
import {
  STEPS,
  type Attempt,
  type Json,
  type LabEvent,
  type NewEvent,
  type Step,
} from "@pa/engine";
import { lessonDeviceKey, type Lesson, type LessonGoal } from "@pa/experiments/lesson";

import { coachHistory } from "./coach-history";

/**
 * The lesson details' ticks (LessonDetails board): each goal ticks itself when the student
 * finishes its step with no finding for its skill left open. Worked out from the attempt's own
 * events, so a resumed or replayed attempt ticks the same goals, and nothing leaves the device.
 */

/** Recorded each time a step is finished (again, too): the mistakes it was finished with open. */
export const LESSON_STEP = "lesson.step";

type Raised = Pick<Finding, "rule" | "skill" | "severity">;
const isMistake = (f: Raised) => f.severity === "error" || f.severity === "warning";

/** Which part of the graph each graph rule judges, for telling the lab's drawing from theirs. */
const graphPart = (rule: string) =>
  rule === "graph-scale-small" || rule === "graph-off-sheet"
    ? "sheet"
    : rule === "graph-points-missing" || rule === "graph-misplotted"
      ? "plotted"
      : rule.startsWith("graph-line")
        ? "line"
        : rule.startsWith("graph-triangle")
          ? "triangle"
          : undefined;

/**
 * The graph findings about what the lab drew for the student (at Auto it draws the scales, points,
 * line or triangle they have not). They are not the student's mistakes, so they hold no goal back.
 */
export const aboutLabsDrawing = <F extends Raised>(
  findings: readonly F[],
  drawn: Readonly<Record<"sheet" | "plotted" | "line" | "triangle", boolean>>,
) =>
  findings.filter((f) => {
    const part = graphPart(f.rule);
    return part !== undefined && drawn[part];
  });

/**
 * The event for finishing a step with these findings still showing. Only mistakes count (errors
 * and warnings, as the coach acts on): a note or a "good" is not left open. `labs` are the ones
 * about the lab's own work, not the student's.
 */
export function lessonStep(step: Step, open: readonly Raised[] = [], labs: readonly Raised[] = []) {
  const labRules = [...new Set(labs.filter(isMistake).map((f) => f.rule))];
  return {
    kind: LESSON_STEP,
    data: {
      step,
      open: open
        .filter((f) => isMistake(f) && !labRules.includes(f.rule))
        .map(({ rule, skill }) => ({ rule, skill })),
      labs: labRules,
    },
  } satisfies NewEvent;
}

/** The steps whose work starts from the results table. */
const NEEDS_TABLE: ReadonlySet<Step> = new Set(["tabulate", "plot", "analyse"]);

export type GoalState = "todo" | "done" | "put-right" | "not-yet";

export interface GoalProgress {
  goal: LessonGoal;
  state: GoalState;
  /** The coach's hints for the goal's skill raised in its step: what was put right, or is open. */
  hints: ReturnType<typeof coachHistory>;
}

/** Each goal's state, from the attempt's events and the steps it has completed. */
export function lessonProgress(
  lesson: Lesson,
  attempt: Attempt,
  events: readonly LabEvent[],
  completed: readonly Step[],
): GoalProgress[] {
  // The last time each step was finished, what was left open then; and every rule raised about the
  // lab's own work in it. What the lab drew becomes the student's on finishing, so a later finish
  // reports it as open: it stays the lab's.
  const open = new Map<Step, { rule: string; skill: string }[]>();
  const labs = new Map<Step, Set<string>>();
  // The table, the graph and the result all start from the results table. A step may be passed
  // without one, but its goal waits for it: nothing was tabulated, plotted or worked out.
  let tabulated = false;
  for (const e of events) {
    if (e.kind === "table.start") tabulated = true;
    if (e.kind !== LESSON_STEP) continue;
    const d = (e.data ?? {}) as Record<string, Json>;
    if (typeof d.step !== "string" || !(STEPS as readonly string[]).includes(d.step)) continue;
    const step = d.step as Step;
    open.set(
      step,
      (Array.isArray(d.open) ? d.open : []).flatMap((o) => {
        const { rule, skill } = (o ?? {}) as Record<string, Json>;
        return typeof rule === "string" && typeof skill === "string" ? [{ rule, skill }] : [];
      }),
    );
    const mine = labs.get(step) ?? new Set<string>();
    for (const r of Array.isArray(d.labs) ? d.labs : []) if (typeof r === "string") mine.add(r);
    labs.set(step, mine);
  }
  const history = coachHistory(attempt, events);
  return lesson.goals.map((goal) => {
    const theirs = (x: { rule: string; skill: string }) =>
      x.skill === goal.skill && !labs.get(goal.step)?.has(x.rule);
    const hints = history.filter((h) => h.step === goal.step && theirs(h));
    const finished = completed.includes(goal.step) || open.has(goal.step);
    const state: GoalState = !finished
      ? "todo"
      : open.get(goal.step)?.some(theirs) || (NEEDS_TABLE.has(goal.step) && !tabulated)
        ? "not-yet"
        : hints.length
          ? "put-right"
          : "done";
    return { goal, state, hints };
  });
}

export const ticked = (s: GoalState) => s === "done" || s === "put-right";

/** Keeps the steps whose goals ticked in this browser, for the experiment page. */
export function saveDeviceTicks(experimentId: string, progress: readonly GoalProgress[]) {
  try {
    window.localStorage.setItem(
      lessonDeviceKey(experimentId),
      JSON.stringify(progress.filter((p) => ticked(p.state)).map((p) => p.goal.step)),
    );
  } catch {
    // Private mode: the page shows the goals without ticks.
  }
}
