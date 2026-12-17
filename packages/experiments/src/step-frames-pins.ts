// The step frames (step-frames.ts) for the converging lens with two pins, in their own module: its lab imports them by path.
import type { StepFrames } from "./step-frames";

/** Measure opens on the lens and the search pin. Every other step shows the whole bench. */
export const PINS_FRAMES: StepFrames = {
  question: [],
  predict: [],
  build: [],
  check: [],
  measure: ["lens", "pin-search"],
  tabulate: [],
  plot: [],
  analyse: [],
  conclude: [],
  report: [],
};
