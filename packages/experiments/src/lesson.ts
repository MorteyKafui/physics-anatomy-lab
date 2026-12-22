import type { Skill } from "@pa/analysis";
import type { Step } from "@pa/engine";

/**
 * A practical's lesson details (LessonDetails board, approved by Mortey on 18 December 2026): what
 * the student will learn, how hard the practical is and about how long it takes. Each practical
 * declares them in its own module (lesson-<practical>.ts), imported by path, so the labs share no
 * code for it. The words are in @pa/i18n/lesson, under lesson.<practical>.<step>.
 */
export type Difficulty = "introductory" | "intermediate" | "advanced";

/**
 * One goal: it ticks itself when the student finishes `step` with no finding for `skill` left
 * open. If they made the mistake and put it right first, it still ticks.
 */
export interface LessonGoal {
  step: Step;
  skill: Skill;
}

export interface Lesson {
  difficulty: Difficulty;
  /** About how long a first try takes on Auto, help included, in minutes. */
  minutes: number;
  /** Three or four goals, in the order of their steps. */
  goals: readonly LessonGoal[];
}

/**
 * Where the last attempt's ticks are kept in this browser only (ADR 0050): a list of the steps
 * whose goals ticked. The lab writes it; the experiment page reads it.
 */
export const lessonDeviceKey = (experimentId: string) => `pa:lesson:${experimentId}`;
