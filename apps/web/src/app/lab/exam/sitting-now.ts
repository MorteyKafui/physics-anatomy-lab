import { createContext } from "react";

/**
 * Whether an exam is being sat. A checklist ticks itself as each thing comes right, which would tell
 * a candidate what an examiner is there to find out, so in an exam there is none (ADR 0060).
 */
export const SittingNow = createContext(false);
