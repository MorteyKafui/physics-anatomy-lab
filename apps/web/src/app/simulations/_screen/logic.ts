/**
 * The simulation screen's logic, kept free of React so it is tested on its own: snapping a
 * slider's value, reading a typed value, the share link's state, and the "Try this" prompts.
 */

/** A number the visitor can change: a slider, a typed value and the ± buttons. */
export interface NumberSpec {
  readonly min: number;
  readonly max: number;
  /** The slider's step; every value snaps to it. */
  readonly step: number;
  /** How many decimals the value is shown with. */
  readonly decimals: number;
  /** The small and large ± buttons, in the control's unit. */
  readonly fine: number;
  readonly coarse: number;
}

const decimalsOf = (step: number) => {
  const text = String(step);
  const dot = text.indexOf(".");
  return dot < 0 ? 0 : text.length - dot - 1;
};

/** Keep a value within the control's range and on its step (rounding clean of float noise). */
export function snap(value: number, spec: NumberSpec): number {
  if (!Number.isFinite(value)) return spec.min;
  const kept = Math.min(spec.max, Math.max(spec.min, value));
  const steps = Math.round((kept - spec.min) / spec.step);
  const snapped = Math.min(spec.max, spec.min + steps * spec.step);
  return Number(snapped.toFixed(Math.max(decimalsOf(spec.step), decimalsOf(spec.min))));
}

/** Move by `delta` (a ± button or an arrow key), then snap. */
export const nudge = (value: number, delta: number, spec: NumberSpec) => snap(value + delta, spec);

/**
 * Read a typed value. Accepts a comma as the decimal mark ("2,5") and spaces; anything that is
 * not a number gives undefined, so the box shows the last good value again.
 */
export function readTyped(text: string, spec: NumberSpec): number | undefined {
  const cleaned = text.trim().replace(/\s+/g, "").replace(",", ".");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return undefined;
  return snap(Number(cleaned), spec);
}

export const shown = (value: number, spec: NumberSpec) => value.toFixed(spec.decimals);

/** What the share link carries: each control's value under its id. */
export type SharedState = Readonly<Record<string, string>>;

/** The share link's query for a state, controls in their own order. */
export function encodeState(values: SharedState): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) params.set(key, value);
  return params.toString();
}

/**
 * Read a share link's query. Only the ids the simulation knows are read, each through its own
 * `accept` (which snaps a number or checks a choice), so a hand-edited link cannot set anything
 * out of range.
 */
export function decodeState(
  query: string,
  accept: Readonly<Record<string, (raw: string) => string | undefined>>,
): Record<string, string> {
  const params = new URLSearchParams(query);
  const out: Record<string, string> = {};
  for (const [key, check] of Object.entries(accept)) {
    const raw = params.get(key);
    if (raw === null) continue;
    const ok = check(raw);
    if (ok !== undefined) out[key] = ok;
  }
  return out;
}

/**
 * A "Try this" prompt: something to find. It checks itself against the history of states the
 * visitor has been through, so "make the load four times as big" can compare with an earlier
 * load, and against the tools they have out. Nothing is marked: a prompt is only ever open or
 * found.
 */
export interface Prompt<S> {
  readonly id: string;
  /** True once the visitor has got there. */
  readonly found: (
    now: S,
    before: readonly S[],
    layers: Readonly<Record<string, boolean>>,
  ) => boolean;
}

/**
 * The prompt just found, if any, given the newest state and the ones before it (oldest first).
 * Prompts are offered one at a time, in order, so only the first one still open is checked.
 */
export function foundNow<P extends Prompt<S>, S>(
  prompts: readonly P[],
  now: S,
  before: readonly S[],
  already: { readonly has: (id: string) => boolean },
  layers: Readonly<Record<string, boolean>> = {},
): P | undefined {
  const next = prompts.find((p) => !already.has(p.id));
  return next?.found(now, before, layers) ? next : undefined;
}

/** Keep the history short: the states the visitor settled on, newest last, at most `limit`. */
export function remember<S>(
  history: readonly S[],
  state: S,
  same: (a: S, b: S) => boolean,
  limit = 40,
) {
  const last = history.at(-1);
  if (last !== undefined && same(last, state)) return history;
  return [...history, state].slice(-limit);
}

/** Axis ticks from `min` to `max`: a "nice" step (1, 2 or 5 × 10ⁿ), about `count` of them. */
export function niceTicks(max: number, count = 5, min = 0): number[] {
  if (!(max > min)) return [min];
  const raw = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step)
    ticks.push(Number(v.toFixed(10)));
  return ticks;
}
