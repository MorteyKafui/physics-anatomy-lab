// Helpers every practical's report shares: kept apart from ./content.ts, which carries the
// pendulum's report, so a practical's report and the run review load only what they use.
import { formatQuantity, type Quantity, type Skill } from "@pa/analysis";
import { coachIsOn, helpLevelFor, type CoachState, type LabEvent, type Snapshot } from "@pa/engine";

/** The help level a skill was done at: "on my own" once the coach is off. */
export const levelOf = (state: CoachState, skill: Skill) =>
  coachIsOn(state) ? helpLevelFor(state, skill) : "on-my-own";

/** A typed answer as the student wrote it, or the worked-out value in the unit given. */
export const answerText = (
  typed: { value: string; unit: string } | undefined,
  worked: Quantity | undefined,
  unit: string,
) =>
  typed && typed.value.trim() !== ""
    ? `${typed.value.trim()} ${typed.unit}`.trim()
    : worked
      ? formatQuantity(worked, 3, unit)
      : undefined;

/** A figure the report draws itself, as at the end of the run. */
export function figureAtTheEnd(
  kind: "bench" | "graph",
  events: readonly LabEvent[],
  caption: string,
): Snapshot {
  const last = events.at(-1);
  return {
    id: `report-${kind}`,
    kind,
    step: "report",
    caption,
    auto: true,
    takenAt: last?.at ?? 0,
    point: { seq: Number.MAX_SAFE_INTEGER, device: "~", id: "~" },
    bench: undefined,
    deleted: false,
  };
}
