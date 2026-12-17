/**
 * The resonance tube's numbers, all from the model in @pa/physics (AGENTS.md rule 1): the set-up
 * the visitor makes, and what it gives. Kept apart from React so it is tested on its own.
 */
import { RESONANCE_TUBE_SETUP, tubeAt } from "@pa/apparatus/resonance-tube";
import {
  endCorrection,
  fromTwoResonances,
  loudness,
  loudnessDb,
  resonanceLength,
  speedOfSound,
  TUNING_FORKS,
  wavelength,
} from "@pa/physics";

export interface TubeState {
  /** The air column, mouth to water, cm. */
  readonly airColumn: number;
  /** The fork's frequency, Hz. */
  readonly fork: number;
  /** The room's (and the air's) temperature, °C. */
  readonly temperature: number;
}

/** The school set of forks, as on the sonometer. */
export const FORKS = TUNING_FORKS;

const [REACH_LO, REACH_HI] = RESONANCE_TUBE_SETUP.reach;
export const AIR = {
  min: Math.ceil(REACH_LO * 1000) / 10,
  max: Math.floor(REACH_HI * 1000) / 10,
  step: 0.1,
  decimals: 1,
  fine: 0.1,
  coarse: 1,
} as const;
/** A laboratory from a cold morning to a hot afternoon. */
export const TEMPERATURE = { min: 10, max: 40, step: 1, decimals: 0, fine: 1, coarse: 5 } as const;

export const INITIAL: TubeState = {
  airColumn: Math.round(RESONANCE_TUBE_SETUP.start * 1000) / 10,
  fork: 512,
  temperature: 28,
};

/** Loudness, as a share of the loudest, at or above which the tube is said to be resonating: −3 dB. */
export const RESONATING = Math.SQRT1_2;

export interface TubeReadings {
  readonly speed: number;
  readonly lambda: number;
  /** End correction, m. */
  readonly e: number;
  /** First and second resonance lengths, m; undefined when out of the tube's reach. */
  readonly l1: number | undefined;
  readonly l2: number | undefined;
  /** How loud the tube answers the fork, 0 to 1. */
  readonly loudness: number;
  readonly db: number;
  /** The resonance the column is at (1, 2, …), or 0. */
  readonly resonance: number;
}

const inReach = (l: number | undefined) =>
  l !== undefined && l >= REACH_LO && l <= REACH_HI ? l : undefined;

/** Every reading for a set-up, from the model. */
export function readingsOf(s: TubeState): TubeReadings {
  const tube = tubeAt(s.temperature);
  const l = s.airColumn / 100;
  const a = loudness(tube, l, s.fork) ?? 0;
  let resonance = 0;
  if (a >= RESONATING) {
    // The nearest resonance length is the one the column is at.
    let best = Number.POSITIVE_INFINITY;
    for (let n = 1; n <= 12; n++) {
      const ln = resonanceLength(tube, s.fork, n);
      if (ln === undefined) continue;
      if (Math.abs(ln - l) < best) {
        best = Math.abs(ln - l);
        resonance = n;
      }
      if (ln > l) break;
    }
  }
  return {
    speed: speedOfSound(s.temperature) ?? Number.NaN,
    lambda: wavelength(tube, s.fork) ?? Number.NaN,
    e: endCorrection(tube) ?? Number.NaN,
    l1: inReach(resonanceLength(tube, s.fork, 1)),
    l2: inReach(resonanceLength(tube, s.fork, 2)),
    loudness: a,
    db: loudnessDb(tube, l, s.fork) ?? Number.NEGATIVE_INFINITY,
    resonance,
  };
}

/** Every resonance the visitor can reach with this fork and air, cm, shortest first. */
export function peaksOf(s: TubeState): number[] {
  const tube = tubeAt(s.temperature);
  const out: number[] = [];
  for (let n = 1; n <= 12; n++) {
    const l = inReach(resonanceLength(tube, s.fork, n));
    if (l !== undefined) out.push(l * 100);
  }
  return out;
}

/** The loudness curve over the tube's reach, cm against 0–1, with each peak drawn at its top. */
export function loudnessCurve(s: TubeState): [number, number][] {
  const tube = tubeAt(s.temperature);
  const xs = new Set<number>();
  for (let x = AIR.min; x <= AIR.max + 1e-9; x += 0.1) xs.add(Math.round(x * 100) / 100);
  for (const p of peaksOf(s)) {
    xs.add(p);
    for (const d of [-0.05, 0.05]) xs.add(Math.round((p + d) * 1000) / 1000);
  }
  return [...xs]
    .filter((x) => x >= AIR.min && x <= AIR.max)
    .sort((a, b) => a - b)
    .map((x) => [x, loudness(tube, x / 100, s.fork) ?? 0]);
}

/** v = 2f(L₂ − L₁), from the model's own two resonance lengths: no end correction needed. */
export function speedFromTwo(s: TubeState): number | undefined {
  const tube = tubeAt(s.temperature);
  const a = resonanceLength(tube, s.fork, 1);
  const b = resonanceLength(tube, s.fork, 2);
  if (a === undefined || b === undefined) return undefined;
  return fromTwoResonances(s.fork, a, b)?.speed;
}
