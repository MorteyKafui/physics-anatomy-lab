/**
 * The load on a spring's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor
 * makes, and what it gives. Kept apart from React so it is tested on its own.
 */
import { SPRING_SETUP } from "@pa/apparatus/mass-on-a-spring";
import {
  placeById,
  springEnergy,
  springMotion,
  springPeriod,
  springPeriodLight,
  springStretch,
  type LoadedSpring,
  type PlaceId,
} from "@pa/physics";

export interface SpringState {
  /** The hanger and its slotted masses, g. */
  readonly load: number;
  /** The spring's stiffness, N/m, which names it. */
  readonly stiffness: number;
  /** How far below its rest the load is let go from, cm. */
  readonly pull: number;
  readonly place: PlaceId;
}

export const LOAD = {
  min: SPRING_SETUP.each * 1000,
  max: SPRING_SETUP.each * SPRING_SETUP.most * 1000,
  step: SPRING_SETUP.each * 1000,
  decimals: 0,
  fine: SPRING_SETUP.each * 1000,
  coarse: 100,
} as const;
export const PULL = { min: 0.5, max: 5, step: 0.5, decimals: 1, fine: 0.5, coarse: 1 } as const;
export const STIFFNESSES = [15, 25, 40] as const;
/** Where the stand can be taken. On Jupiter the soft spring would stretch past the bench. */
export const PLACES = ["earth", "moon", "mars"] as const;
/** The springs are 20 g each, and the air stops them slowly: to 1/e of the height in 40 s. */
export const SPRING_GRAMS = 20;
export const DECAY = 40;

export const INITIAL: SpringState = { load: 100, stiffness: 25, pull: 3, place: "earth" };

export const springOf = (s: SpringState): LoadedSpring => ({
  load: s.load / 1000,
  stiffness: s.stiffness,
  springMass: SPRING_GRAMS / 1000,
  decay: DECAY,
});
export const gOf = (s: SpringState) => placeById(s.place).g;

export interface SpringReadings {
  /** One bounce, s, and bounces a second. */
  readonly period: number;
  readonly frequency: number;
  /** The school formula's period, s. */
  readonly light: number;
  /** How far the spring stretches at rest, cm. */
  readonly stretch: number;
  /** N. */
  readonly weight: number;
  /** The fastest it moves, cm/s, and the energy it is let go with, mJ. */
  readonly fastest: number;
  readonly energy: number;
}

export function readingsOf(s: SpringState): SpringReadings {
  const spring = springOf(s);
  const period = springPeriod(spring);
  return {
    period,
    frequency: 1 / period,
    light: springPeriodLight(spring.load, spring.stiffness),
    stretch: springStretch(spring, gOf(s)) * 100,
    weight: spring.load * gOf(s),
    // A quarter of the way through the first bounce, on its way up.
    fastest: springMotion(spring, s.pull / 100, period / 4).v * 100,
    energy: springEnergy(spring, springMotion(spring, s.pull / 100, 0)).total * 1000,
  };
}

/** t seconds after it is let go: cm above rest, cm/s, and mJ. */
export function motionOf(s: SpringState, t: number) {
  const spring = springOf(s);
  const now = springMotion(spring, s.pull / 100, t);
  const e = springEnergy(spring, now);
  return {
    x: now.x * 100,
    v: now.v * 100,
    moving: e.moving * 1000,
    stored: e.stored * 1000,
    total: e.total * 1000,
  };
}

const loads = Array.from({ length: 41 }, (_, i) => 10 + i * 10);

/** T² against the load, g against s², for this spring. */
export const periodCurve = (s: SpringState): [number, number][] =>
  loads.map((load) => [load, readingsOf({ ...s, load }).period ** 2]);

/** The stretch against the load, g against cm, for this spring and place. */
export const stretchCurve = (s: SpringState): [number, number][] =>
  loads.map((load) => [load, readingsOf({ ...s, load }).stretch]);

/** The next of 1, 2 or 5 times a power of ten at or above a value: a steady end for an axis. */
export function roof(value: number) {
  const power = 10 ** Math.floor(Math.log10(value));
  return power * ([1, 2, 5, 10].find((n) => n * power >= value * (1 - 1e-9)) ?? 10);
}
