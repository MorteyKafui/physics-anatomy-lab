/**
 * The resonance tube's numbers, all from the model in @pa/physics (AGENTS.md rule 1): the set-up
 * the visitor makes, and what it gives. Kept apart from React so it is tested on its own.
 */
import { reachOf, RESONANCE_TUBE_SETUP, tubeAt } from "@pa/apparatus/resonance-tube";
import {
  echoes,
  endCorrection,
  fromTwoResonances,
  loudness,
  loudnessDb,
  resonanceLength,
  speedOfSound,
  TUNING_FORKS,
  wavelength,
  type Echoes,
} from "@pa/physics";

import { snap } from "../_screen/logic";

export interface TubeState {
  /** The air column, mouth to water, cm. */
  readonly airColumn: number;
  /** The fork's frequency, Hz. */
  readonly fork: number;
  /** The room's (and the air's) temperature, °C. */
  readonly temperature: number;
  /** Open at the bottom too: a sliding tube with no water. */
  readonly open: boolean;
  /** The fork's note is not said (a puzzle's). */
  readonly unmarked?: boolean;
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

/** Any note a fork could have here can be typed; the school set is one press away. */
export const FORK = { min: 200, max: 600, step: 0.1, decimals: 1, fine: 1, coarse: 10 } as const;

/** Short of the first resonance, so there is something to find. */
export const INITIAL: TubeState = { airColumn: 13, fork: 512, temperature: 28, open: false };

/** The shortest and longest column this tube can have, cm. */
export const reachIn = (s: { readonly open: boolean }) =>
  reachOf(s.open).map((m) => Math.round(m * 1000) / 10) as [number, number];
/** The set-up, with its column brought within what its tube can do. */
export function fitted<S extends TubeState>(s: S): S {
  const [lo, hi] = reachIn(s);
  const airColumn = Math.min(hi, Math.max(lo, s.airColumn));
  return airColumn === s.airColumn ? s : { ...s, airColumn };
}

/** The set-up and the tools hung in the tube: where the sound meter is, and the ruler's ends, m. */
export interface TubeBench extends TubeState {
  readonly probe: number;
  readonly ends: readonly [number, number];
}
export const BENCH: TubeBench = { ...INITIAL, probe: 0.05, ends: [0.02, 0.14] };

/** What the ruler reads, m. */
export const gapOf = (s: TubeBench) => Math.abs(s.ends[1] - s.ends[0]);
/** Loud enough to say the visitor has found the boom, not only come near it. */
export const BOOMING = 0.97;
/** How near half a wavelength the ruler must read: a centimetre or so, m. */
export const RULED = 0.012;
/** The speed of sound the visitor's own ruler gives, m/s: v = 2f × the gap between two booms. */
export const speedFromGap = (s: TubeBench) => {
  const [top, bottom] = [Math.min(...s.ends), Math.max(...s.ends)];
  return fromTwoResonances(s.fork, top, bottom)?.speed;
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
  readonly echoes: Echoes | undefined;
}

const inReach = (s: TubeState, l: number | undefined) => {
  const [lo, hi] = reachOf(s.open);
  return l !== undefined && l >= lo && l <= hi ? l : undefined;
};

/** Every reading for a set-up, from the model. */
export function readingsOf(s: TubeState): TubeReadings {
  const tube = tubeAt(s.temperature, s.open);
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
    l1: inReach(s, resonanceLength(tube, s.fork, 1)),
    l2: inReach(s, resonanceLength(tube, s.fork, 2)),
    loudness: a,
    db: loudnessDb(tube, l, s.fork) ?? Number.NEGATIVE_INFINITY,
    resonance,
    echoes: echoes(tube, l, s.fork),
  };
}

/** Each resonance the visitor can reach with this fork and air, by its number, cm. */
export function resonancesOf(s: TubeState): [n: number, cm: number][] {
  const tube = tubeAt(s.temperature, s.open);
  return Array.from({ length: 12 }, (_, i) => i + 1).flatMap((n): [number, number][] => {
    const l = inReach(s, resonanceLength(tube, s.fork, n));
    return l === undefined ? [] : [[n, l * 100]];
  });
}
/** Where they are, cm, shortest first. */
export const peaksOf = (s: TubeState) => resonancesOf(s).map(([, l]) => l);
/** The column brought to the n-th resonance, or left alone where the tube is too short for it. */
export function at<S extends TubeState>(s: S, n: number): S {
  const l = resonancesOf(s).find(([m]) => m === n)?.[1];
  return l === undefined ? s : { ...s, airColumn: snap(l, AIR) };
}

/** The loudness curve over the tube's reach, cm against 0–1, with each peak drawn at its top. */
export function loudnessCurve(s: TubeState): [number, number][] {
  const tube = tubeAt(s.temperature, s.open);
  const [lo, hi] = reachIn(s);
  const xs = new Set<number>();
  for (let x = lo; x <= hi + 1e-9; x += 0.1) xs.add(Math.round(x * 100) / 100);
  for (const p of peaksOf(s)) {
    xs.add(p);
    for (const d of [-0.05, 0.05]) xs.add(Math.round((p + d) * 1000) / 1000);
  }
  return [...xs]
    .filter((x) => x >= lo && x <= hi)
    .sort((a, b) => a - b)
    .map((x) => [x, loudness(tube, x / 100, s.fork) ?? 0]);
}
