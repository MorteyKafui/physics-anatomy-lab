/**
 * The trolley's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and
 * what it gives. Kept apart from React so it is tested on its own.
 */
import { PULL_SETUP, TROLLEY_SETUP, type TrolleySurface } from "@pa/apparatus/trolley-on-a-ramp";
import {
  placeById,
  trolleyAcceleration,
  trolleyEnergy,
  trolleyRun,
  trolleyStays,
  type Trolley,
  type TrolleyRun,
} from "@pa/physics";

export interface TrolleyState {
  /** The ramp's slope, degrees. */
  readonly slope: number;
  /** Where the trolley's back starts, cm down the ramp from the motion sensor. */
  readonly start: number;
  /** How fast it is pushed up the ramp as it is let go, m/s; 0 for not at all. */
  readonly push: number;
  /** Brass on the trolley, g. */
  readonly load: number;
  /** What touches the ramp: its wheels alone, or a pad as well. */
  readonly surface: TrolleySurface;
  /** On a level track, pulled by a hanging mass, in place of the slope and the push (pulled.ts). */
  readonly pulled: boolean;
  /** What hangs, g: the hanger and its discs. The rest of the six discs ride on the trolley. */
  readonly hanging: number;
  /** An unmarked parcel on the trolley, g, while its mass is to be found. */
  readonly parcel?: number;
}

export const SLOPE = { min: 1, max: 20, step: 0.5, decimals: 1, fine: 0.5, coarse: 2 } as const;
export const START = {
  min: (TROLLEY_SETUP.top + 0.05) * 100,
  max: (TROLLEY_SETUP.bottom - 0.1) * 100,
  step: 1,
  decimals: 0,
  fine: 1,
  coarse: 10,
} as const;
export const PUSH = { min: 0, max: 2, step: 0.1, decimals: 1, fine: 0.1, coarse: 0.5 } as const;
export const LOAD = { min: 0, max: 1000, step: 250, decimals: 0, fine: 250, coarse: 250 } as const;

export const HANGING = {
  min: PULL_SETUP.disc,
  max: PULL_SETUP.disc * PULL_SETUP.discs,
  step: PULL_SETUP.disc,
  decimals: 0,
  fine: PULL_SETUP.disc,
  coarse: 100,
} as const;
/** The trolley must start before the hanging mass has landed. */
export const START_PULLED = {
  ...START,
  max: Math.round((PULL_SETUP.landing - 0.2) * 100),
} as const;

/** The trolley with nothing on it, and its four wheels, kg. */
export const EMPTY = 0.5;
export const WHEELS = 0.048;
export const SURFACES = ["wheels", "felt", "wood", "rubber"] as const;
/**
 * What rubs on the ramp, as a share of its push, moving and holding still: good bearings, and pads on
 * metal. Tables give wood on clean metal 0.2 to 0.6 holding, with 0.30 typical, and rubber on steel
 * 0.64 to 0.86 (engineeringtoolbox.com/friction-coefficients-d_778.html, engineersedge.com and
 * mechguru.com, read 24 December 2026). Neither gives rubber on aluminium, nor felt: felt's is ours.
 */
export const RUBBING = {
  wheels: { moving: 0.003, holding: 0.003 },
  felt: { moving: 0.12, holding: 0.15 },
  wood: { moving: 0.2, holding: 0.3 },
  rubber: { moving: 0.6, holding: 0.7 },
} as const;
export const G = placeById("earth").g;

export const INITIAL: TrolleyState = {
  slope: 8,
  start: 30,
  push: 0,
  load: 0,
  surface: "wheels",
  pulled: false,
  hanging: 100,
};
export const INITIAL_PULLED: TrolleyState = { ...INITIAL, pulled: true };

export const trolleyOf = (s: TrolleyState): Trolley => ({
  mass: EMPTY + s.load / 1000,
  wheels: WHEELS,
  rubbing: RUBBING[s.surface].moving,
  holding: RUBBING[s.surface].holding,
});
export const rampOf = (s: TrolleyState) => ({ slope: (s.slope * Math.PI) / 180, g: G });

const runs = new WeakMap<TrolleyState, TrolleyRun>();
/** Its journey, worked out once for each set-up: every frame asks for it. */
export function runOf(s: TrolleyState): TrolleyRun {
  let run = runs.get(s);
  if (!run) {
    run = trolleyRun(trolleyOf(s), rampOf(s), {
      start: s.start / 100,
      push: s.push,
      top: TROLLEY_SETUP.top,
      bottom: TROLLEY_SETUP.bottom,
    });
    runs.set(s, run);
  }
  return run;
}
/** One that does not move at all is watched for as long as it takes to be sure. */
const SURE = 1.5;
/** When there is no more to see, s. */
export const endOf = (s: TrolleyState) => runOf(s).ends || SURE;

export interface TrolleyReadings {
  /** Down the ramp, m/s²; 0 where it stays. */
  readonly acceleration: number;
  /** While it goes up, and by the school formula. */
  readonly slowing: number;
  readonly formula: number;
  /** As it reaches the stop at the end of its journey, m/s, and how long that takes, s. */
  readonly last: number;
  readonly time: number;
  /** The most energy it has, J, and how much of it friction has taken by the end. */
  readonly energy: number;
  readonly lost: number;
  readonly stays: boolean;
}
export function readingsOf(s: TrolleyState): TrolleyReadings {
  const [trolley, ramp, run] = [trolleyOf(s), rampOf(s), runOf(s)];
  const stays = trolleyStays(trolley, ramp);
  const just = run.at(run.ends * (1 - 1e-9));
  const energy = (t: number) => trolleyEnergy(trolley, ramp, run.at(t), TROLLEY_SETUP.bottom).total;
  const first = energy(0);
  return {
    acceleration: stays ? 0 : trolleyAcceleration(trolley, ramp),
    slowing: trolleyAcceleration(trolley, ramp, true),
    formula: ramp.g * Math.sin(ramp.slope),
    last: run.how === "stopped" ? 0 : Math.abs(just.v),
    time: run.ends,
    energy: first,
    lost: run.ends ? first - energy(run.ends * (1 - 1e-9)) : 0,
    stays,
  };
}

/** t seconds after it is let go; nothing once it has reached a stop. */
export function momentOf(s: TrolleyState, t: number) {
  const run = runOf(s);
  if (run.how !== "stopped" && t > run.ends) return { x: NaN, v: NaN, a: NaN, e: NaN };
  const now = run.at(Math.min(t, run.how === "stopped" ? t : run.ends * (1 - 1e-9)));
  return { ...now, e: trolleyEnergy(trolleyOf(s), rampOf(s), now, TROLLEY_SETUP.bottom) };
}

/** The next of a few round numbers at or above a value: a steady end for an axis. */
export function roof(value: number) {
  const power = 10 ** Math.floor(Math.log10(value));
  return power * [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((n) => n * power >= value * (1 - 1e-9))!;
}
export const spanOf = (s: TrolleyState) => roof(endOf(s) * 1.02);

const slopes = Array.from({ length: 39 }, (_, i) => SLOPE.min + i * SLOPE.step);
const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
/** Acceleration against the sine of the slope: a straight line whose slope is nearly g. */
export const slopeCurve = (s: TrolleyState): [number, number][] =>
  slopes.map((slope) => [sin(slope), readingsOf({ ...s, slope, push: 0 }).acceleration]);
export const sineOf = (s: TrolleyState) => sin(s.slope);

/** Speed squared at the bottom against how far it rolled from rest, m against m²/s². */
export const squareCurve = (s: TrolleyState): [number, number][] => [
  [0, 0],
  [1.7, 2 * readingsOf(s).acceleration * 1.7],
];
/** Where the set-up is on that line: from rest at its start to the bottom. */
export function squareOf(s: TrolleyState): [number, number] {
  const far = TROLLEY_SETUP.bottom - s.start / 100;
  return [far, 2 * readingsOf(s).acceleration * far];
}
