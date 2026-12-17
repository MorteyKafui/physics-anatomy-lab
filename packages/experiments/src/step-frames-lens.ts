// The step frames (step-frames.ts) for the converging lens, in their own module: its lab imports them by path.
import type { StepFrames } from "./step-frames";

/** Measure opens on the lens and the screen. Every other step shows the whole bench. */
export const LENS_FRAMES: StepFrames = {
  question: [],
  predict: [],
  build: [],
  check: [],
  measure: ["lens", "screen"],
  tabulate: [],
  plot: [],
  analyse: [],
  conclude: [],
  report: [],
};
