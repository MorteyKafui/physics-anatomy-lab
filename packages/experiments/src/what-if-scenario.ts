/**
 * Open on the bench, for every practical other than the pendulum (FixExperiment board, "What if:
 * converging lens"; docs/content/ai-tutor-brief.md, "Opening a what-if scenario on the bench").
 * A what-if attempt opens with its scenario as its first event: the practical's What if values
 * (what-if.ts), which its bench then runs in place of the apparatus the seed made. Kept apart from
 * what-if.ts, and free of imports, so a lab reading its scenario carries no other practical's model.
 */
import type { LabEvent, NewEvent } from "@pa/engine";

export const SCENARIO_EVENT = "scenario.set";

/** The values a what-if run's bench uses, by the What if control's id. */
export type Scenario = Readonly<Record<string, number>>;

export function practicalScenarioEvent(experiment: string, set: Scenario): NewEvent {
  return { kind: SCENARIO_EVENT, data: { experiment, set: { ...set } } };
}

/**
 * The scenario an event sets for a practical, if it is one: every value a finite number and
 * every id the practical needs there. Anything else is not a scenario, and the bench keeps its own.
 */
export function scenarioFor(
  e: LabEvent,
  experiment: string,
  ids: readonly string[],
): Scenario | undefined {
  if (e.kind !== SCENARIO_EVENT) return undefined;
  const d = (e.data ?? {}) as { experiment?: unknown; set?: unknown };
  if (d.experiment !== experiment || typeof d.set !== "object" || d.set === null) return undefined;
  const set = d.set as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const id of ids) {
    const v = set[id];
    if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
    out[id] = v;
  }
  return out;
}

/** A what-if run's scenario, from its events; undefined in any other run. */
export function scenarioOf(
  events: readonly LabEvent[],
  experiment: string,
  ids: readonly string[],
): Scenario | undefined {
  for (const e of events) {
    const s = scenarioFor(e, experiment, ids);
    if (s) return s;
  }
  return undefined;
}

/** The steps a what-if run starts past: the bench is built the right way, and it opens at Measure. */
export function throughCheck(built: readonly NewEvent[]): NewEvent[] {
  const events: NewEvent[] = [];
  for (const step of ["question", "predict", "build", "check"] as const) {
    if (step !== "question") events.push({ kind: "step.go-to", data: { step } });
    if (step === "build") events.push(...built);
    events.push({ kind: "step.complete", data: { step } });
  }
  events.push({ kind: "step.go-to", data: { step: "measure" } });
  return events;
}
