/**
 * The vibrating string's numbers, all from the model in @pa/physics (AGENTS.md rule 1): the
 * set-up the visitor makes, and what it gives. Kept apart from React so it is tested on its own.
 */
import { massStack, SONOMETER_SETUP } from "@pa/apparatus/sonometer";
import {
  drivenResponse,
  harmonicFrequency,
  harmonicWavelength,
  resonanceBand,
  SONOMETER_WIRES,
  sonometerWireById,
  tensionFromLoad,
  TUNING_FORKS,
  waveSpeed,
  wireLinearDensity,
} from "@pa/physics";

export interface StringState {
  /** Load on the hanger, hanger included, kg. */
  readonly load: number;
  /** Length between the bridges, cm. */
  readonly length: number;
  /** The wire's id in SONOMETER_WIRES. */
  readonly wire: string;
  /** The fork's frequency, Hz. */
  readonly fork: number;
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

/** Well below the fork's note, so there is something to find. */
export const INITIAL: StringState = { load: 2.5, length: 60, wire: "steel-30", fork: 256 };

/** How many loops the rider is shaken by, at most: the model's driven modes. */
const MODES = 4;

export interface StringReadings {
  readonly mu: number;
  readonly tension: number;
  readonly speed: number;
  readonly f1: number;
  readonly lambda: number;
  /** The harmonic the fork is in resonance with, or 0. */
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
  for (let n = 1; n <= MODES; n++) {
    const band = resonanceBand(s.fork, speed, SONOMETER_SETUP.q, 1, n);
    if (band && l >= band[0] && l <= band[1]) {
      resonance = n;
      break;
    }
  }
  return { mu, tension, speed, f1, lambda, resonance };
}

/**
 * How strongly the wire answers the fork, 0 to 1: its strongest mode's driven response over Q
 * (1 at the peak of a resonance). Sets how loudly the wire sings along.
 */
export function answer(s: StringState): number {
  const { speed } = readingsOf(s);
  const l = s.length / 100;
  let best = 0;
  for (let n = 1; n <= MODES; n++) {
    const fn = harmonicFrequency(n, l, speed);
    if (fn === undefined) continue;
    best = Math.max(best, (drivenResponse(s.fork, fn, SONOMETER_SETUP.q) ?? 0) / SONOMETER_SETUP.q);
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
