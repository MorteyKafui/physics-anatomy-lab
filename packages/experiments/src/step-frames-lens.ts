// The step frames (step-frames.ts) for the converging lens, in their own module: its lab imports them by path.
import { framesFor } from "./step-frames";

/** Measure opens on the lens and the screen. */
export const LENS_FRAMES = framesFor({ measure: ["lens", "screen"] });
