import { asStep, STEPS, type Command, type GuidedState, type Step } from "@pa/engine";

/**
 * The steps a run leaves out, by how it is run. An exam has no Introduction (the question stays
 * beside the bench) and no notes (nothing is said about the work until it is handed in, ADR 0060);
 * its last step is where part (b) is answered. A step left out is in no strip, and the lab carries
 * the attempt straight past it (use-attempt.ts). Every experiment builds all eight.
 */
const LEFT_OUT: Readonly<Record<string, readonly Step[]>> = { exam: ["introduction", "conclude"] };
const leftOut = (mode: string | undefined) => (mode && LEFT_OUT[mode]) || [];

/** The steps a run shows, in order. */
export const shownSteps = (mode?: string): readonly Step[] =>
  STEPS.filter((s) => !leftOut(mode).includes(s));

/** Whether a run leaves a step out. */
export const isHidden = (step: Step, mode?: string) => leftOut(mode).includes(step);

/** "Step n of total": the step's place among the steps the run shows. */
export function stepPlace(step: Step, mode?: string) {
  const shown = shownSteps(mode);
  const i = shown.indexOf(step);
  return { n: (i < 0 ? 0 : i) + 1, total: shown.length };
}

/** The share of the steps that are done, as a whole percent. */
export function percentDone(completed: readonly Step[], mode?: string) {
  const shown = shownSteps(mode);
  return Math.round((shown.filter((s) => completed.includes(s)).length / shown.length) * 100);
}

/**
 * The command that carries an attempt on from a step it leaves out: finish the step, then go to the
 * very next one. Undefined once the attempt stands on a step it shows.
 */
export function pastHidden(
  state: Pick<GuidedState, "step" | "completed" | "mode">,
): Command | undefined {
  if (!isHidden(state.step, state.mode)) return undefined;
  if (!state.completed.includes(state.step)) return { type: "complete-step" };
  const next = STEPS[STEPS.indexOf(state.step) + 1];
  return next && { type: "go-to-step", step: next };
}

/** The shown step before or after this one, if there is one. */
export function shownNeighbour(step: Step, by: 1 | -1, mode?: string): Step | undefined {
  const shown = shownSteps(mode);
  const i = STEPS.indexOf(step);
  if (by === 1) return shown.find((s) => STEPS.indexOf(s) > i);
  return [...shown].reverse().find((s) => STEPS.indexOf(s) < i);
}

/** The step a link asks for, "?step=measure" (the revision sheet's "See it"), if it is a step. */
export function stepFromLink(search: string): Step | undefined {
  // A link made before the Introduction may name Question, Predict or Check (asStep).
  return asStep(new URLSearchParams(search).get("step"));
}

/** Whether a run has a step: a what-if run stops at Analyse, with no conclusion or report. */
export const inWhatIf = (mode: string, s: Step) =>
  mode !== "what-if" || (s !== "conclude" && s !== "report");

/** The step after this one in a run, or undefined at its end. */
export function nextStepOf(mode: string, s: Step): Step | undefined {
  const next = STEPS[STEPS.indexOf(s) + 1];
  return next && inWhatIf(mode, next) ? next : undefined;
}

/** Whether a step shows the working bench, whose clock then has to be followed. */
export const benchOnScreen = (step: Step | undefined) => step === "build" || step === "measure";
