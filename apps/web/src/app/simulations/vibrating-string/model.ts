/**
 * The vibrating string's numbers, all from the model in @pa/physics (AGENTS.md rule 1): the
 * set-up the visitor makes, and what it gives. Kept apart from React so it is tested on its own.
 */
import { massStack, SONOMETER_SETUP } from "@pa/apparatus/sonometer";
import {
  drivenResponse,
  harmonicFrequency,
  harmonicWavelength,
  pluckMixture,
  resonantLength,
  resonanceBand,
  SONOMETER_WIRES,
  sonometerWireById,
  tensionFromLoad,
  TUNING_FORKS,
  waveSpeed,
  wireLinearDensity,
} from "@pa/physics";

/** What shakes the box: a tuning fork, struck, or a vibrator run by a signal generator. */
export type Shaker = "fork" | "vibrator";

export interface StringState {
  /** Each keeps its own set-up while the other is in use. */
  readonly shaker: Shaker;
  /** Load on the hanger, hanger included, kg. */
  readonly load: number;
  /** Length between the bridges, cm. */
  readonly length: number;
  /** The wire's id in SONOMETER_WIRES. */
  readonly wire: string;
  /** The fork's frequency, Hz. */
  readonly fork: number;
  /** The signal generator's frequency, Hz, and whether it is on. */
  readonly hertz: number;
  readonly on: boolean;
  /** Where the wire is plucked: how far along it from the fixed bridge, %. */
  readonly pluck: number;
  /** An unmarked load, in a can (ADR 0071). */
  readonly can?: boolean;
}

/** The wires the screen offers: 28, 30 and 32 SWG (design/mockups/Simulation.dc.html). */
export const WIRES = SONOMETER_WIRES.filter((w) => [28, 30, 32].includes(w.swg));
/** The forks the screen offers, from a school set (the board's six). */
export const FORKS = TUNING_FORKS.filter((f) => [256, 288, 320, 384, 426.7, 512].includes(f));

export const LOAD = { min: 0.5, max: 5, step: 0.1, decimals: 2, fine: 0.1, coarse: 1 } as const;
export const LENGTH = {
  min: Math.round(SONOMETER_SETUP.reach[0] * 1000) / 10,
  max: Math.round(SONOMETER_SETUP.reach[1] * 1000) / 10,
  step: 0.1,
  decimals: 1,
  fine: 0.1,
  coarse: 1,
} as const;

/** Any note a fork could have here can be typed; the set is one press away. */
export const FORK = { min: 200, max: 600, step: 0.1, decimals: 1, fine: 1, coarse: 10 } as const;

/** A generator reaches far above any fork: the wire's eighth loop and beyond. */
export const HERTZ = { min: 50, max: 1500, step: 0.1, decimals: 1, fine: 1, coarse: 10 } as const;
export const PLUCK = { min: 5, max: 50, step: 1, decimals: 0, fine: 1, coarse: 5 } as const;

/** Well below the fork's note, so there is something to find. */
export const INITIAL: StringState = {
  shaker: "fork",
  load: 2.5,
  length: 60,
  wire: "steel-30",
  fork: 256,
  hertz: 100,
  on: true,
  pluck: 50,
};
export const INITIAL_VIBRATOR: StringState = { ...INITIAL, shaker: "vibrator" };

/** The note the box is shaken with, Hz. */
export const driveOf = (s: StringState) => (s.shaker === "vibrator" ? s.hertz : s.fork);

/** The most loops the wire can be in: the model's driven modes, as the figure has them. */
export const LOOPS = { fork: 4, vibrator: 12 } as const;

export interface StringReadings {
  readonly mu: number;
  readonly tension: number;
  readonly speed: number;
  readonly f1: number;
  readonly lambda: number;
  /** The harmonic the fork or the vibrator is in resonance with, or 0. */
  readonly resonance: number;
}

export function muOf(wireId: string): number {
  const wire = sonometerWireById(wireId) ?? sonometerWireById(INITIAL.wire);
  return wire ? wireLinearDensity(wire) : Number.NaN;
}

/** Every reading for a set-up, from the model. */
export function readingsOf(s: StringState): StringReadings {
  const mu = muOf(s.wire);
  const load = massStack(s.load).load;
  const l = s.length / 100;
  const tension =
    tensionFromLoad(load, SONOMETER_SETUP.g, SONOMETER_SETUP.pulleyLoss) ?? Number.NaN;
  const speed = waveSpeed(tension, mu) ?? Number.NaN;
  const f1 = harmonicFrequency(1, l, speed) ?? Number.NaN;
  const lambda = harmonicWavelength(1, l) ?? Number.NaN;
  let resonance = 0;
  for (let n = 1; n <= LOOPS[s.shaker]; n++) {
    const band = resonanceBand(driveOf(s), speed, SONOMETER_SETUP.q, 1, n);
    if (band && l >= band[0] && l <= band[1]) {
      resonance = n;
      break;
    }
  }
  return { mu, tension, speed, f1, lambda, resonance };
}

/**
 * How strongly the wire answers the fork or the vibrator, 0 to 1: its strongest mode's driven response over Q
 * (1 at the peak of a resonance). Sets how loudly the wire sings along.
 */
export function answer(s: StringState, at = driveOf(s)): number {
  const { speed } = readingsOf(s);
  const l = s.length / 100;
  let best = 0;
  for (let n = 1; n <= LOOPS[s.shaker]; n++) {
    const fn = harmonicFrequency(n, l, speed);
    if (fn === undefined) continue;
    best = Math.max(best, (drivenResponse(at, fn, SONOMETER_SETUP.q) ?? 0) / SONOMETER_SETUP.q);
  }
  return Math.min(1, best);
}

/** The fundamental for the same wire and length with a different load (for the "four times" prompt). */
export function f1With(s: StringState, load: number): number {
  return readingsOf({ ...s, load }).f1;
}

/** How near the fork's note counts as the same: too close for an ear to tell, Hz. */
export const SAME_NOTE = 2;

/** The wire's lowest note at every length the bridge can reach, cm against Hz. */
export function noteCurve(s: StringState): [number, number][] {
  const { speed } = readingsOf(s);
  const out: [number, number][] = [];
  for (let l = LENGTH.min; l <= LENGTH.max; l += 1)
    out.push([l, harmonicFrequency(1, l / 100, speed) ?? Number.NaN]);
  return out;
}

/**
 * How far the wire swings at every note the generator can make, Hz against a share of the most it can.
 * Its peaks are narrow, so it is worked out closely round each.
 */
export function answerCurve(s: StringState): [number, number][] {
  const { f1 } = readingsOf(s);
  const at = new Set<number>([s.hertz]);
  for (let f = HERTZ.min; f <= HERTZ.max; f += 5) at.add(f);
  for (let n = 1; n <= LOOPS.vibrator; n++)
    for (let i = -24; i <= 24; i++) {
      const f = n * f1 * (1 + Math.sign(i) * (i / 24) ** 2 * 0.06);
      if (f >= HERTZ.min && f <= HERTZ.max) at.add(f);
    }
  return [...at].sort((a, b) => a - b).map((f) => [f, answer({ ...s, shaker: "vibrator" }, f)]);
}

/** What a pluck there is made of: each harmonic's swing beside the first's. */
export const HARMONICS = 10;
export const mixtureOf = (s: StringState) => pluckMixture(s.pluck / 100, HARMONICS) ?? [];

/** The same as a graph of one upright line for each harmonic. */
export const mixtureCurve = (s: StringState): [number, number][] => [
  [0, 0],
  ...mixtureOf(s).flatMap((share, i): [number, number][] => [
    [i + 0.999, 0],
    [i + 1, share],
    [i + 1.001, 0],
  ]),
];

/** The length between the bridges, cm, at which the wire answers a note in n loops. */
export const loopLength = (s: StringState, n: number) =>
  (resonantLength(s.fork, readingsOf(s).speed, n) ?? Number.NaN) * 100;
