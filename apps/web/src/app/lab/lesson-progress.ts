import type { Finding, Skill } from "@pa/analysis";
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

/** Recorded each time a step is finished (again, too): the skills it was finished with open. */
export const LESSON_STEP = "lesson.step";

const SKILLS: readonly Skill[] = [
  "apparatus",
  "measurement",
  "tabulation",
  "graph",
  "analysis",
  "writing",
];

/**
 * The event for finishing a step with these findings still showing. Only mistakes count (errors
 * and warnings, as the coach acts on): a note or a "good" is not left open.
 */
export function lessonStep(step: Step, open: readonly Pick<Finding, "skill" | "severity">[] = []) {
  const skills = [
    ...new Set(
      open.filter((f) => f.severity === "error" || f.severity === "warning").map((f) => f.skill),
    ),
  ].sort();
  return { kind: LESSON_STEP, data: { step, open: skills } } satisfies NewEvent;
}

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
  // The last time each step was finished, the skills left open then.
  const open = new Map<Step, readonly Skill[]>();
  for (const e of events) {
    if (e.kind !== LESSON_STEP) continue;
    const d = (e.data ?? {}) as Record<string, Json>;
    if (typeof d.step !== "string" || !(STEPS as readonly string[]).includes(d.step)) continue;
    const skills = Array.isArray(d.open)
      ? d.open.filter((s): s is Skill => typeof s === "string" && SKILLS.includes(s as Skill))
      : [];
    open.set(d.step as Step, skills);
  }
  const history = coachHistory(attempt, events);
  return lesson.goals.map((goal) => {
    const hints = history.filter((h) => h.step === goal.step && h.skill === goal.skill);
    const finished = completed.includes(goal.step) || open.has(goal.step);
    const state: GoalState = !finished
      ? "todo"
      : open.get(goal.step)?.includes(goal.skill)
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
