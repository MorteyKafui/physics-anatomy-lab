// The step frames (step-frames.ts) for the simple pendulum, in their own module: its lab imports them by path.
import type { StepFrames } from "./step-frames";

/** Measure opens on the rule at the clamp and the bob's mark. Every other step shows the whole bench. */
export const PENDULUM_FRAMES: StepFrames = {
  question: [],
  predict: [],
  build: [],
  check: [],
  measure: ["clamp", "bob"],
  tabulate: [],
  plot: [],
  analyse: [],
  conclude: [],
  report: [],
};
