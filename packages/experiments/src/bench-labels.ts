import type { Step } from "@pa/engine";

/**
 * Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board, approved by
 * Mortey on 18 December 2026). Each practical declares them in its own module of plain data,
 * which its lab imports by path (@pa/experiments/bench-labels-<practical>) and loads after the
 * bench: the labs share no code for it.
 *
 * A label is pinned to a part its figure names (data-part), as the step camera's frames are, and
 * shows the right way beside the wrong way, each with the number it gives. Every number is worked
 * out here from packages/physics (AGENTS.md rule 1); the words are messages under
 * lab.labels.<practical>.<id> (@pa/i18n/bench-labels), with these numbers as their parameters.
 */
export interface BenchLabel {
  /** The label's own name, for its words: lab.labels.<practical>.<id>.title, .good, .bad, .why. */
  readonly id: string;
  /** The part it is pinned to, by the figure's data-part name. */
  readonly part: string;
  /** Where on the part's box the pin sits, as fractions across and down; the centre by default. */
  readonly at?: readonly [number, number];
  /** The numbers the right way gives, as shown (already rounded): the parameters of .goodValue. */
  readonly good: Readonly<Record<string, string>>;
  /** The numbers the wrong way gives: the parameters of .badValue. */
  readonly bad: Readonly<Record<string, string>>;
}

export interface BenchLabels {
  readonly experiment: string;
  /** The labels each step shows on the bench; most steps have none. */
  readonly labels: Readonly<Partial<Record<Step, readonly BenchLabel[]>>>;
  /**
   * The steps where candidates most often lose marks, from the practical's mistake list: each has
   * its reasons as the message lab.tricky.<practical>.<step>.
   */
  readonly tricky: readonly Step[];
  /** Roughly how long each step takes, in minutes; they add up to the lesson's time (lesson.ts). */
  readonly minutes: Readonly<Record<Step, number>>;
}

/** A number to a fixed number of decimal places, as a label shows it. */
export const fixed = (value: number, digits: number) => {
  if (!Number.isFinite(value))
    throw new RangeError(`a label's number must be finite, got ${value}`);
  return value.toFixed(digits);
};
