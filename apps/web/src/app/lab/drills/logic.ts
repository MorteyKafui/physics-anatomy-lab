import { decimalsForResolution } from "@pa/analysis";
import { benchPeriod, READING_PLAN, simplePendulum } from "@pa/experiments";
import { DEFAULT_ENVIRONMENT } from "@pa/instruments";

/**
 * The skill drills' rules (SkillDrill board): short, unmarked practice the first time a student
 * uses an instrument. Every reading they read comes from the bench's model.
 */

/** A number as people type it ("35.93", " 35,93 s"), with how many decimal places it was given to. */
function typed(text: string): { value: number; places: number } | undefined {
  const m = text.replace(",", ".").match(/-?\d+(?:\.(\d+))?/);
  if (!m) return undefined;
  return { value: Number(m[0]), places: m[1]?.length ?? 0 };
}

/**
 * Stopwatch readings to practise on: 20 oscillations at the reading plan's lengths, in the lab's
 * room, to the stopwatch's least count.
 */
export function stopwatchDrillTimes(): number[] {
  const r = simplePendulum.stopwatch.resolution;
  const places = decimalsForResolution(r);
  return READING_PLAN.lengths.map((l) =>
    Number(
      (Math.round((simplePendulum.swings * benchPeriod(DEFAULT_ENVIRONMENT.g, l)) / r) * r).toFixed(
        places,
      ),
    ),
  );
}

export type StopwatchCheck = "right" | "short" | "wrong" | "empty";

/**
 * A stopwatch reading: right when it is the display's value to the least count; "short" when it is
 * that value cut to fewer places (a common slip: the last digit is the least count); else wrong.
 */
export function checkStopwatchReading(
  answer: string,
  shown: number,
  resolution: number,
): StopwatchCheck {
  if (!answer.trim()) return "empty";
  const n = typed(answer);
  if (!n) return "wrong";
  const places = decimalsForResolution(resolution);
  if (n.places === places && Math.abs(n.value - shown) < resolution / 2) return "right";
  if (n.places < places && n.value === Number(shown.toFixed(n.places))) return "short";
  return "wrong";
}

export type Eye = "above" | "level" | "below";

/**
 * How far the mark seems to move along the rule when the eye is not level with it, cm: the mark
 * on the thread sits a little in front of the rule's face, so looking down on it shows it lower
 * on the scale (a longer reading), looking up shows it higher.
 */
export const parallaxShift = (eye: Eye) => (eye === "above" ? 0.4 : eye === "below" ? -0.4 : 0);

export type RuleCheck = "right" | "short" | "parallax" | "wrong";

/** A metre-rule reading: only one taken with the eye level counts, to the rule's 0.1 cm. */
export function checkRuleReading(answer: string, trueCm: number, eye: Eye): RuleCheck {
  if (eye !== "level") return "parallax";
  const n = typed(answer);
  if (!n) return "wrong";
  if (n.places >= 1 && Math.abs(n.value - trueCm) < 0.05) return "right";
  if (n.places === 0 && n.value === Math.round(trueCm)) return "short";
  return "wrong";
}
