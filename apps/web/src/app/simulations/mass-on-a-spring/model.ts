/**
 * The load on a spring's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor
 * makes, and what it gives. Kept apart from React so it is tested on its own.
 */
import { SPRING_SETUP, type SpringBrake } from "@pa/apparatus/mass-on-a-spring";
import {
  dragged,
  joinSprings,
  placeById,
  springEnergy,
  springMotion,
  springPeriod,
  springPeriodLight,
  springShares,
  springStretch,
  type LoadedSpring,
  type PlaceId,
  type SpringJoin,
} from "@pa/physics";

export interface SpringState {
  /** The hanger and its slotted masses, g. */
  readonly load: number;
  /** The stiffness of each spring, N/m, which names it. */
  readonly stiffness: number;
  /** One spring, or two alike end to end or side by side. */
  readonly join: SpringJoin;
  /** What holds it back besides the air. */
  readonly brake: SpringBrake;
  /** The load is an unmarked can (a puzzle's), of any mass. */
  readonly can: boolean;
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

/**
 * The magnet's drag along its strip, N for each m/s, with the strip a little way off and right behind
 * it. Our own estimates of what a small magnet by a 4 mm aluminium strip does, not measurements.
 */
export const DRAG: Readonly<Record<SpringBrake, number>> = { none: 0, far: 0.05, near: 0.4 };
export const BRAKES = ["none", "far", "near"] as const;
export const JOINS = ["one", "series", "parallel"] as const;

export const INITIAL: SpringState = {
  load: 100,
  stiffness: 25,
  join: "one",
  brake: "none",
  can: false,
  pull: 3,
  place: "earth",
};

const springs = new WeakMap<SpringState, LoadedSpring>();
/** The one spring that all of them make together, with what holds it back; the same one each time. */
export function springOf(s: SpringState): LoadedSpring {
  const spring = springs.get(s) ?? makeSpring(s);
  springs.set(s, spring);
  return spring;
}
const makeSpring = (s: SpringState): LoadedSpring =>
  dragged(
    joinSprings(
      {
        load: s.load / 1000,
        stiffness: s.stiffness,
        springMass: SPRING_GRAMS / 1000,
        decay: DECAY,
      },
      s.join,
    ),
    DRAG[s.brake],
  );
export const gOf = (s: SpringState) => placeById(s.place).g;

/** The heaviest load that clears the stand's foot when it is pulled down as far as it can be, g. */
export function mostOf(s: SpringState): number {
  const long = SPRING_SETUP.natural * (s.join === "series" ? 2 : 1);
  const room = SPRING_SETUP.room - long - PULL.max / 100;
  for (let load: number = LOAD.max; load > LOAD.min; load -= LOAD.step)
    if (springStretch(springOf({ ...s, load }), gOf(s)) <= room) return load;
  return LOAD.min;
}

/** The set-up, with some of its load taken off if it would touch the stand's foot. */
export function fitted(s: SpringState): SpringState {
  const most = mostOf(s);
  return s.load > most ? { ...s, load: most } : s;
}

export interface SpringReadings {
  /** The stiffness of all the springs together, N/m. */
  readonly joint: number;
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
  /** Seconds until it bounces only half as high. */
  readonly half: number;
}

export function readingsOf(s: SpringState): SpringReadings {
  const spring = springOf(s);
  const period = springPeriod(spring);
  const rate = (2 * Math.PI) / period;
  return {
    joint: spring.stiffness,
    period,
    frequency: 1 / period,
    light: springPeriodLight(spring.load, spring.stiffness),
    stretch: springStretch(spring, gOf(s)) * 100,
    weight: spring.load * gOf(s),
    // On its first way up: after a quarter of a bounce, or sooner where it is held back.
    fastest: springMotion(spring, s.pull / 100, Math.atan2(rate, 1 / spring.decay) / rate).v * 100,
    energy: springEnergy(spring, springMotion(spring, s.pull / 100, 0)).total * 1000,
    half: spring.decay * Math.LN2,
  };
}

/** t seconds after it is let go: cm above rest, cm/s, and each share of the energy, mJ. */
export function motionOf(s: SpringState, t: number) {
  const spring = springOf(s);
  const now = springMotion(spring, s.pull / 100, t);
  const e = springShares(spring, gOf(s), s.pull / 100, now);
  return {
    x: now.x * 100,
    v: now.v * 100,
    moving: e.moving * 1000,
    spring: e.spring * 1000,
    height: e.height * 1000,
    heat: e.heat * 1000,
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
