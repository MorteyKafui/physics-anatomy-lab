// The step frames (step-frames.ts) for the method of mixtures with a hot solid, in their own module: its lab imports them by path.
import type { StepFrames } from "./step-frames";

/** Measure opens on the thermometer in the calorimeter. Every other step shows the whole bench. */
export const SOLID_FRAMES: StepFrames = {
  question: [],
  predict: [],
  build: [],
  check: [],
  measure: ["calorimeter", "thermometer"],
  tabulate: [],
  plot: [],
  analyse: [],
  conclude: [],
  report: [],
};
