// The step frames (step-frames.ts) for the method of mixtures with a hot solid, in their own module: its lab imports them by path.
import { framesFor } from "./step-frames";

/** Measure opens on the thermometer in the calorimeter. */
export const SOLID_FRAMES = framesFor({ measure: ["calorimeter", "thermometer"] });
