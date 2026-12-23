/**
 * The planet and its star's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor
 * makes, and the path it gives. Kept apart from React so it is tested on its own.
 */
import {
  ASTRONOMICAL_UNIT,
  circularSpeed,
  EARTH_IN_SUNS,
  escapeSpeed,
  orbitFrom,
  SUN_GM,
  YEAR,
  type Orbit,
} from "@pa/physics";

export interface OrbitState {
  /** The star's mass, in Suns. */
  readonly star: number;
  /** Where the planet starts, AU from the star. */
  readonly distance: number;
  /** How fast it starts, straight across, km/s. */
  readonly speed: number;
}

export const STAR = { min: 0.5, max: 2, step: 0.1, decimals: 1, fine: 0.1, coarse: 0.5 } as const;
export const DISTANCE = {
  min: 0.5,
  max: 2,
  step: 0.05,
  decimals: 2,
  fine: 0.05,
  coarse: 0.5,
} as const;
/** Any slower and it would fall into the largest star from the nearest start. */
export const SPEED = { min: 15, max: 90, step: 0.1, decimals: 1, fine: 0.1, coarse: 5 } as const;

/** Slower than a circle needs, so there is a stretched path to look at and a circle to find. */
export const INITIAL: OrbitState = { star: 1, distance: 1, speed: 25 };

/** The planet has the Earth's mass. */
export const gmOf = (s: OrbitState) => SUN_GM * (s.star + EARTH_IN_SUNS);
export const METRES = ASTRONOMICAL_UNIT;
export const SECONDS = YEAR;

/** The furthest the drawing reaches, AU: past it the planet has left. */
export const EDGE = 6;
/** Room left round the path. */
const ROOM = 1.12;

export function orbitOf(s: OrbitState): Orbit {
  return orbitFrom({ gm: gmOf(s), distance: s.distance * METRES, speed: s.speed * 1000 });
}

export interface OrbitView {
  readonly orbit: Orbit;
  /** How far the drawing reaches, AU. */
  readonly reach: number;
  /** When the planet goes past its edge, years; Infinity when it never does. */
  readonly leaves: number;
}
let newest: { readonly key: string; readonly view: OrbitView } | undefined;
/** The path, and how it is drawn: worked out once for the figure, the graphs and the readings. */
export function viewOf(s: OrbitState): OrbitView {
  const key = `${s.star} ${s.distance} ${s.speed}`;
  if (newest?.key === key) return newest.view;
  const orbit = orbitOf(s);
  const furthest = orbit.furthest / METRES;
  const reach = Math.min(EDGE, furthest * ROOM);
  let leaves = Infinity;
  if (furthest > EDGE) {
    const out = (years: number) => {
      const m = orbit.at(years * SECONDS);
      return Math.hypot(m.x, m.y) / METRES;
    };
    // On its way out the distance only grows, up to the furthest point.
    let [lo, hi] = [0, orbit.period ? orbit.period / SECONDS / 2 : 50];
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (out(mid) < EDGE) lo = mid;
      else hi = mid;
    }
    leaves = (lo + hi) / 2;
  }
  const view = { orbit, reach, leaves };
  newest = { key, view };
  return view;
}

export interface OrbitReadings {
  /** Years once round, and AU half the longest way across; undefined if it never comes back. */
  readonly year: number | undefined;
  readonly halfWidth: number | undefined;
  readonly eccentricity: number;
  /** AU. */
  readonly nearest: number;
  readonly furthest: number;
  /** km/s for a circle from here, and the least that gets away. */
  readonly circle: number;
  readonly escape: number;
}
export function readingsOf(s: OrbitState): OrbitReadings {
  const o = viewOf(s).orbit;
  return {
    year: o.period && o.period / SECONDS,
    halfWidth: o.halfWidth && o.halfWidth / METRES,
    eccentricity: o.eccentricity,
    nearest: o.nearest / METRES,
    furthest: o.furthest / METRES,
    circle: circularSpeed(gmOf(s), s.distance * METRES) / 1000,
    escape: escapeSpeed(gmOf(s), s.distance * METRES) / 1000,
  };
}

/** Years from the start: AU from the star, km/s, and MJ for each kilogram of the planet. */
export function momentOf(s: OrbitState, years: number) {
  const m = viewOf(s).orbit.at(years * SECONDS);
  const r = Math.hypot(m.x, m.y);
  const v = Math.hypot(m.vx, m.vy);
  const moving = (v * v) / 2 / 1e6;
  const stored = -gmOf(s) / r / 1e6;
  return { distance: r / METRES, speed: v / 1000, moving, stored, total: moving + stored };
}

/** The same, or NaN once it has left the drawing. */
export function trackOf(s: OrbitState, key: keyof ReturnType<typeof momentOf>) {
  return (years: number) =>
    years > viewOf(s).leaves + 1e-9 ? Number.NaN : momentOf(s, years)[key];
}

/** The next of 1, 1.5, 2, 3, 4, 5, 6 or 8 times a power of ten at or above a value. */
export function roof(value: number) {
  const power = 10 ** Math.floor(Math.log10(value));
  return power * ([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((n) => n * power >= value - 1e-9) ?? 10);
}

/** Years across the graph: a turn and a bit, or until it has left. */
export function spanOf(s: OrbitState) {
  const { leaves } = viewOf(s);
  const year = readingsOf(s).year ?? Infinity;
  return roof(Math.min(leaves * 1.05, year * 1.25));
}

/** Kepler's third law for this star: half-widths cubed against years squared. */
export const keplerLine = (s: OrbitState): [number, number][] => {
  const gm = gmOf(s);
  const slope = ((4 * Math.PI ** 2) / gm) * (METRES ** 3 / SECONDS ** 2);
  return [
    [0, 0],
    [12, 12 * slope],
  ];
};
