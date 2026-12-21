/**
 * "Where the model breaks" (design/mockups/ModelBreaks.dc.html): the slider that walks one thing
 * on the bench from where the simple formula holds to where it fails. Kept free of React so it is
 * tested on its own. Every simulation declares one `Walk`, in its own walk.ts.
 */
import type { NumberSpec } from "./logic";

/** Something the simple formula leaves out, and how much it matters at this point of the walk. */
export interface Effect {
  readonly id: string;
  /** "The wire stretches as it swings". */
  readonly name: string;
  /** What it does here, with its number: made only when it is shown. */
  readonly words: () => string;
  /** How far it moves the answer, in the gap's unit (or any size with its own `limit`). */
  readonly size: number;
  /** The size from which it matters. Defaults to the smallest step the apparatus shows. */
  readonly limit?: number;
}

/** The two predictions at one point of the walk, both from @pa/physics. */
export interface Prediction {
  readonly formula: number;
  readonly full: number;
  readonly effects: readonly Effect[];
}

export interface Walk<S> {
  /** What the formula takes for granted, and what to do about it. */
  readonly lead: string;
  /** What the slider walks: "How far the wire swings, a". */
  readonly label: string;
  readonly unit: string;
  readonly unitName: string;
  readonly spec: NumberSpec;
  /** Where the slider opens. */
  readonly start: number;
  readonly formulaLabel: string;
  readonly fullLabel: string;
  /** The unit and decimals of the two predictions. */
  readonly answer: { readonly unit: string; readonly decimals: number };
  /** The gap's unit and decimals; `scale` turns the answer's unit into it. */
  readonly gap: { readonly unit: string; readonly decimals: number; readonly scale: number };
  /** The smallest step the apparatus shows, in the gap's unit, for this set-up. */
  readonly step: (s: S) => number;
  /** "one 1 mm step of the bridge, 0.66 Hz". */
  readonly stepWords: (s: S) => string;
  /** "steps of the bridge". */
  readonly stepsName: string;
  /** Both predictions with the bench as it is and the walk at x. */
  readonly at: (s: S, x: number) => Prediction;
  /** The "Try this" prompt that sends the visitor here, and what is said once they cross over. */
  readonly prompt: { readonly text: string; readonly why: (edge: string) => string };
}

export interface Judged extends Prediction {
  /** full − formula, in the gap's unit. */
  readonly gap: number;
  readonly percent: number;
  /** The gap over the smallest step the apparatus shows. */
  readonly steps: number;
  readonly holds: boolean;
  readonly matters: readonly Effect[];
  readonly safe: readonly Effect[];
}

/** The verdict at x: the formula holds while the gap is under the smallest step you can see. */
export function judge<S>(walk: Walk<S>, s: S, x: number): Judged {
  const p = walk.at(s, x);
  const step = walk.step(s);
  const gap = (p.full - p.formula) * walk.gap.scale;
  const matter = (e: Effect) => Math.abs(e.size) >= (e.limit ?? step);
  return {
    ...p,
    gap,
    percent: Math.abs((p.full - p.formula) / p.formula) * 100,
    steps: Math.abs(gap) / step,
    holds: Math.abs(gap) < step,
    matters: p.effects.filter(matter),
    safe: p.effects.filter((e) => !matter(e)),
  };
}

export interface Stretch {
  readonly from: number;
  readonly to: number;
  readonly holds: boolean;
}

export interface Survey {
  /** The gap's size at every step of the slider. */
  readonly curve: readonly (readonly [number, number])[];
  /** Where the formula holds and where it breaks, in order along the slider. */
  readonly stretches: readonly Stretch[];
}

export function survey<S>(walk: Walk<S>, s: S): Survey {
  const { min, max, step: dx, decimals } = walk.spec;
  const step = walk.step(s);
  const curve: (readonly [number, number])[] = [];
  const count = Math.round((max - min) / dx);
  for (let i = 0; i <= count; i++) {
    const x = Number((min + i * dx).toFixed(decimals + 2));
    const p = walk.at(s, x);
    curve.push([x, Math.abs(p.full - p.formula) * walk.gap.scale]);
  }
  const stretches: Stretch[] = [];
  let from = min;
  for (let i = 1; i < curve.length; i++) {
    const [x0, g0] = curve[i - 1]!;
    const [x1, g1] = curve[i]!;
    if (g0 < step === g1 < step) continue;
    // The crossing, between two neighbouring steps, on a straight line.
    const edge = x0 + ((step - g0) / (g1 - g0)) * (x1 - x0);
    stretches.push({ from, to: edge, holds: g0 < step });
    from = edge;
  }
  stretches.push({ from, to: max, holds: curve.at(-1)![1] < step });
  return { curve, stretches };
}
