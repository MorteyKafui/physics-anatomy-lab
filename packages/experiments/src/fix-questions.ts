/**
 * Every practical's Fix the experiment questions, by practical. A practical added later adds its
 * own part here; packages/experiments/test/fix-the-experiment.test.ts fails any practical in the
 * lab that has fewer than FIX_MIN_QUESTIONS.
 */
import { LENS_FIX, PINS_FIX } from "./fix-converging-lens";
import { SOLID_FIX, WATER_FIX } from "./fix-mixtures";
import { OHMS_LAW_FIX } from "./fix-ohms-law";
import { PENDULUM_FIX } from "./fix-pendulum";
import { fixQuestions, type FixPractical, type FixQuestion } from "./fix-the-experiment";

/** Each practical has at least this many questions (the approved board: three, about 3 minutes). */
export const FIX_MIN_QUESTIONS = 3;

const PARTS: readonly FixPractical<never>[] = [
  PENDULUM_FIX,
  OHMS_LAW_FIX,
  LENS_FIX,
  PINS_FIX,
  WATER_FIX,
  SOLID_FIX,
] as unknown as readonly FixPractical<never>[];

const cache = new Map<string, readonly FixQuestion[]>();

/** A practical's questions, worked out once; none for a practical that has no part yet. */
export function fixQuestionsFor(experiment: string): readonly FixQuestion[] {
  const hit = cache.get(experiment);
  if (hit) return hit;
  const part = PARTS.find((p) => p.experiment === experiment);
  const questions = part ? fixQuestions(part) : [];
  cache.set(experiment, questions);
  return questions;
}

/** The practicals that have Fix the experiment. */
export const FIX_PRACTICALS: readonly string[] = PARTS.map((p) => p.experiment);
