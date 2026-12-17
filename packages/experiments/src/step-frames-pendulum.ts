// The step frames (step-frames.ts) for the simple pendulum, in their own module: its lab imports them by path.
import { framesFor } from "./step-frames";

/** Measure opens on the rule at the clamp and the bob's mark. */
export const PENDULUM_FRAMES = framesFor({ measure: ["clamp", "bob"] });
