import type { Step } from "@pa/engine";

/**
 * What the bench view shows as each step opens (StepCamera board, approved by Mortey on
 * 17 December 2026): the parts of the bench the step is about, by the names the practical's
 * figure gives them (its data-part). The lab's bench view eases to the box round those parts and
 * dims the rest; an empty list is the whole bench. Every practical names a frame for every step,
 * each in its own module, which its lab imports by path (@pa/experiments/step-frames-<practical>).
 */
export type StepFrames = Readonly<Record<Step, readonly string[]>>;

/** The whole bench: nothing framed, nothing dimmed. */
export const WHOLE_BENCH: readonly string[] = [];

/** A practical's frames: the whole bench at every step but those it names. */
export const framesFor = (framed: Partial<Record<Step, readonly string[]>>): StepFrames => ({
  question: WHOLE_BENCH,
  predict: WHOLE_BENCH,
  build: WHOLE_BENCH,
  check: WHOLE_BENCH,
  measure: WHOLE_BENCH,
  tabulate: WHOLE_BENCH,
  plot: WHOLE_BENCH,
  analyse: WHOLE_BENCH,
  conclude: WHOLE_BENCH,
  report: WHOLE_BENCH,
  ...framed,
});
