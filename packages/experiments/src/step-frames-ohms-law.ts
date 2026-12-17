// The step frames (step-frames.ts) for Ohm's law, in their own module: its lab imports them by path.
import type { StepFrames } from "./step-frames";

/** Measure opens on the key, the two meters and the jockey. Every other step shows the whole bench. */
export const OHMS_LAW_FRAMES: StepFrames = {
  question: [],
  predict: [],
  build: [],
  check: [],
  measure: ["key", "voltmeter", "ammeter", "jockey"],
  tabulate: [],
  plot: [],
  analyse: [],
  conclude: [],
  report: [],
};
