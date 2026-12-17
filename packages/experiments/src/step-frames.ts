import type { Step } from "@pa/engine";

/**
 * What the bench view shows as each step opens (StepCamera board, approved by Mortey on
 * 17 December 2026): the parts of the bench the step is about, by the names the practical's
 * figure gives them (its data-part). The lab's bench view eases to the box round those parts and
 * dims the rest; an empty list is the whole bench. Every practical names a frame for every step, in
 * its own module of plain lists, which its lab imports by path
 * (@pa/experiments/step-frames-<practical>): the labs share no code for it.
 */
export type StepFrames = Readonly<Record<Step, readonly string[]>>;
