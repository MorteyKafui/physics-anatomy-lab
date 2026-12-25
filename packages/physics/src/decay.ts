/**
 * Radioactive decay: a number of nuclei, each as likely as any other to decay in the next second
 * whatever has gone before, and a Geiger tube that catches some of what comes off.
 *
 * On average N = N₀ ½^(t/T). Really it is chance, and with few nuclei it shows. `decayRun` plays it out
 * in short steps: how many of those left decay in a step is drawn from the binomial distribution, and
 * so is how many of those the tube catches. The same seed gives the same run.
 *
 * The tube is blind for a time τ after each count, so at n arrivals a second it shows only
 * n ÷ (1 + nτ). The share it can catch is that of the whole sphere that its window fills.
 *
 * Seconds, metres. Cross-checked against validation/pa_validation/decay.py.
 */
export const decayConstant = (halfLife: number): number => Math.LN2 / halfLife;
/** The share left after so long, on average. */
export const shareLeft = (halfLife: number, t: number): number => 2 ** (-t / halfLife);
/** The share of all directions from a point that a round window fills, seen square on. */
export const windowShare = (radius: number, distance: number): number =>
  0.5 * (1 - distance / Math.hypot(distance, radius));
/** What a tube shows when so many arrive each second and it is blind for `dead` after each. */
export const shownRate = (arriving: number, dead: number): number =>
  arriving / (1 + arriving * dead);

/** Numbers from 0 up to 1 that look like chance, the same for the same seed (mulberry32). */
export function chanceFrom(seed: number): () => number {
  let a = Math.imul(seed + 1, 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** How many of n happen, each with chance p. */
export function binomial(n: number, p: number, next: () => number): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (p > 0.5) return n - binomial(n, 1 - p, next);
  const mean = n * p;
  if (mean < 30) {
    // From one that happens to the next: the number between them is geometric.
    let [count, at] = [0, 0];
    const log = Math.log1p(-p);
    for (;;) {
      at += Math.floor(Math.log(1 - next()) / log) + 1;
      if (at > n) return count;
      count += 1;
    }
  }
  // Many: the bell curve, by Box and Muller.
  const bell = Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return Math.min(n, Math.max(0, Math.round(mean + bell * Math.sqrt(mean * (1 - p)))));
}

export interface DecaySetup {
  readonly nuclei: number;
  readonly halfLife: number;
  /** The share of decays whose radiation reaches the tube and is caught. */
  readonly caught: number;
  /** Counts each second from everything else about, and the tube's dead time. */
  readonly background: number;
  readonly dead: number;
  readonly seed: number;
}
export interface DecayRun {
  readonly step: number;
  /** Nuclei left, and all that has been counted, at the start of each step and at the end. */
  readonly left: Float64Array;
  readonly counted: Float64Array;
}
export function decayRun(s: DecaySetup, step: number, steps: number): DecayRun {
  const next = chanceFrom(s.seed);
  const p = -Math.expm1(-decayConstant(s.halfLife) * step);
  const [left, counted] = [new Float64Array(steps + 1), new Float64Array(steps + 1)];
  left[0] = s.nuclei;
  for (let i = 0; i < steps; i += 1) {
    const gone = binomial(left[i]!, p, next);
    left[i + 1] = left[i]! - gone;
    // The background is many nuclei far away, each hardly likely: the same as chance on a great number.
    const about = binomial(1e6, (s.background * step) / 1e6, next);
    const arriving = binomial(gone, s.caught, next) + about;
    const seen = s.dead > 0 ? 1 / (1 + (arriving / step) * s.dead) : 1;
    counted[i + 1] = counted[i]! + binomial(arriving, seen, next);
  }
  return { step, left, counted };
}
