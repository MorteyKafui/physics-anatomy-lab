// The step frames (step-frames.ts) for Ohm's law, in their own module: its lab imports them by path.
import { framesFor } from "./step-frames";

/** Measure opens on the two meters and the jockey. */
export const OHMS_LAW_FRAMES = framesFor({ measure: ["voltmeter", "ammeter", "jockey"] });
