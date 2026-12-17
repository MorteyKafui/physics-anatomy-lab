// The step frames (step-frames.ts) for the converging lens with two pins, in their own module: its lab imports them by path.
import { framesFor } from "./step-frames";

/** Measure opens on the lens and the search pin. */
export const PINS_FRAMES = framesFor({ measure: ["lens", "pin-search"] });
