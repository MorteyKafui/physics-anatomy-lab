/**
 * Radioactive decay's numbers, all from @pa/physics (AGENTS.md rule 1): one run of chance for each
 * source, the curve it wanders about, and what the counter shows of it. Kept apart from React so it is
 * tested on its own. The screen works in seconds and centimetres.
 */
import {
  decayConstant,
  decayRun,
  shareLeft,
  shownRate,
  windowShare,
  type DecayRun,
} from "@pa/physics";

export const SOURCES = ["radon", "protactinium", "barium"] as const;
export type Source = (typeof SOURCES)[number] | "unmarked";
export interface DecayState {
  readonly source: Source;
  /** Nuclei there are at the start. */
  readonly nuclei: number;
  /** From the source to the tube's window, cm. */
  readonly distance: number;
  /** Which fresh source this is: another number, another run of chance. */
  readonly fresh: number;
  /** The unmarked source's half-life, s. */
  readonly secret: number;
}
/** s. */
export const HALF: Readonly<Record<Exclude<Source, "unmarked">, number>> = {
  radon: 55.6,
  protactinium: 69.5,
  barium: 153.1,
};
export const NUCLEI = [20, 200, 2000, 20_000, 2_000_000] as const;
export const DISTANCE = { min: 1, max: 10, step: 0.5, decimals: 1, fine: 0.5, coarse: 2 } as const;
/** Fresh sources that a link can ask for. */
export const FRESH = 999;
export const INITIAL: DecayState = {
  source: "protactinium",
  nuclei: 20_000,
  distance: 3,
  fresh: 1,
  secret: 0,
};

/** The tube's window, m, how long it is blind after a count, s, and counts from all about, 1/s. */
const WINDOW = 0.012;
export const DEAD = 2e-4;
export const BACKGROUND = 0.4;
/** Half-lives that a run goes on for. */
const LONG = 5;
const STEPS = 4000;

export const halfOf = (s: DecayState) => (s.source === "unmarked" ? s.secret : HALF[s.source]);
export const lambdaOf = (s: DecayState) => decayConstant(halfOf(s));
export const endOf = (s: DecayState) => LONG * halfOf(s);
export const caughtOf = (distance: number) => windowShare(WINDOW, distance / 100);
/** Decays each second at a moment, on average. */
export const activityOf = (s: DecayState, t = 0) =>
  lambdaOf(s) * s.nuclei * shareLeft(halfOf(s), t);
/** What reaches the tube each second, and what it shows of that, on average. */
export const arrivingOf = (s: DecayState, t = 0) =>
  activityOf(s, t) * caughtOf(s.distance) + BACKGROUND;
export const showsOf = (s: DecayState, t = 0) => shownRate(arrivingOf(s, t), DEAD);

const runs = new Map<string, DecayRun>();
function runOf(s: DecayState): DecayRun {
  const key = `${halfOf(s)} ${s.nuclei} ${s.distance} ${s.fresh}`;
  let run = runs.get(key);
  if (!run) {
    run = decayRun(
      {
        nuclei: s.nuclei,
        halfLife: halfOf(s),
        caught: caughtOf(s.distance),
        background: BACKGROUND,
        dead: DEAD,
        // Its own chance for every source, so that a longer half-life is not the same run stretched.
        seed: s.fresh * 7919 + s.nuclei + Math.round(halfOf(s) * 10) * 31,
      },
      endOf(s) / STEPS,
      STEPS,
    );
    if (runs.size > 40) runs.clear();
    runs.set(key, run);
  }
  return run;
}
const at = (s: DecayState, t: number) =>
  Math.min(STEPS, Math.max(0, Math.floor((t / endOf(s)) * STEPS + 1e-9)));
/** Nuclei left, and everything counted, so many seconds after the start. */
export const leftAt = (s: DecayState, t: number) => runOf(s).left[at(s, t)]!;
export const countedAt = (s: DecayState, t: number) => runOf(s).counted[at(s, t)]!;
/** On average. */
export const curveAt = (s: DecayState, t: number) => s.nuclei * shareLeft(halfOf(s), t);
/** How long the counter averages over, s: long enough to tell, short beside the half-life. */
export const windowOf = (s: DecayState) => halfOf(s) / 10;
/** Counts each second over the last little while. */
export function rateAt(s: DecayState, t: number): number {
  const from = Math.max(0, t - windowOf(s));
  const [a, b] = [at(s, from), at(s, t)];
  const run = runOf(s);
  return b === a ? 0 : (run.counted[b]! - run.counted[a]!) / ((b - a) * run.step);
}
/** The same on average: over the same little while, so the two are one behind the other alike. */
export function rateCurve(s: DecayState, t: number): number {
  const middle = t - Math.min(t, windowOf(s)) / 2;
  return showsOf(s, middle);
}

// ---------- numbers as they are read ----------
export const whole = (n: number) => Math.round(n).toLocaleString("en-GB").replace(/,/g, "\u2009");
export const rate = (r: number) => `${r.toFixed(r < 100 ? 1 : 0)} /s`;
export function significant(v: number, n = 3): string {
  if (v === 0 || !Number.isFinite(v)) return "0";
  const places = n - 1 - Math.floor(Math.log10(Math.abs(v)) + 1e-12);
  return v.toFixed(Math.min(8, Math.max(0, places)));
}
