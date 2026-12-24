/**
 * What goes round, and what it goes round, all from @pa/physics (AGENTS.md rule 1): the set-up the
 * visitor makes, and the path it gives. There are two: a planet round a star, in AU and years, and a
 * satellite round the Earth, in thousands of kilometres and hours. Kept apart from React so it is
 * tested on its own.
 */
import {
  ASTRONOMICAL_UNIT,
  circularSpeed,
  EARTH_GM,
  EARTH_IN_SUNS,
  EARTH_RADIUS,
  EARTH_TURN,
  escapeSpeed,
  fociApart,
  halfHeightOf,
  meetsSurface,
  orbitFrom,
  starRadius,
  straightOn,
  straightTo,
  SUN_GM,
  YEAR,
  type Orbit,
  type OrbitMoment,
} from "@pa/physics";

export type Round = "star" | "earth";

export interface OrbitState {
  /** What it goes round. Each keeps its own set-up while the other is looked at. */
  readonly round: Round;
  /** The star's mass, in Suns. */
  readonly star: number;
  /** Where the planet starts, AU from the star. */
  readonly distance: number;
  /** How fast it starts, straight across, km/s. */
  readonly speed: number;
  /** Where the satellite starts, thousands of km from the middle of the Earth, and its speed, km/s. */
  readonly out: number;
  readonly fast: number;
  /** When gravity was turned off, in the run's own unit of time, once it has been. */
  readonly cut?: number | undefined;
  /** A star whose mass is being worked out (ADR 0071). */
  readonly veiled?: boolean;
}

export const STAR = { min: 0.5, max: 2, step: 0.1, decimals: 1, fine: 0.1, coarse: 0.5 } as const;
export const DISTANCE = {
  min: 0.5,
  max: 2,
  step: 0.01,
  decimals: 2,
  fine: 0.01,
  coarse: 0.1,
} as const;
export const SPEED = { min: 0.5, max: 90, step: 0.1, decimals: 1, fine: 0.1, coarse: 5 } as const;
/** From 200 km up, where air hardly slows it, to past where it keeps over one place. */
export const OUT = { min: 6.6, max: 50, step: 0.1, decimals: 1, fine: 0.1, coarse: 5 } as const;
export const FAST = {
  min: 0.1,
  max: 12,
  step: 0.01,
  decimals: 2,
  fine: 0.01,
  coarse: 0.5,
} as const;

/** Slower than a circle needs, so there is a stretched path to look at and a circle to find. */
export const INITIAL: OrbitState = {
  round: "star",
  star: 1,
  distance: 1,
  speed: 25,
  out: 20,
  fast: 4,
};
export const INITIAL_EARTH: OrbitState = { ...INITIAL, round: "earth" };

/** The planet has the Earth's mass; a satellite's is far too small to matter. */
export const gmOf = (s: OrbitState) =>
  s.round === "earth" ? EARTH_GM : SUN_GM * (s.star + EARTH_IN_SUNS);

interface Scale {
  /** Metres and seconds in the units it is shown in. */
  readonly metres: number;
  readonly seconds: number;
  /** The furthest the drawing reaches, in those units: past it, it has left. */
  readonly edge: number;
}
export const SCALES: Readonly<Record<Round, Scale>> = {
  star: { metres: ASTRONOMICAL_UNIT, seconds: YEAR, edge: 6 },
  earth: { metres: 1e6, seconds: 3600, edge: 150 },
};
export const scaleOf = (s: OrbitState) => SCALES[s.round];

/** The Earth's radius, thousands of km, and one turn of it, hours. */
export const GROUND = EARTH_RADIUS / SCALES.earth.metres;
export const DAY = EARTH_TURN / SCALES.earth.seconds;

/** The start, in the units it is shown in, whichever it goes round. */
export const startOf = (s: OrbitState) =>
  s.round === "earth"
    ? { distance: s.out, speed: s.fast }
    : { distance: s.distance, speed: s.speed };
/** The surface it can meet, in the same units of distance. */
export const surfaceOf = (s: OrbitState) =>
  s.round === "earth" ? GROUND : starRadius(s.star) / ASTRONOMICAL_UNIT;

/** Thousands of km as they are said, to the nearest ten: "13 360 km", its spaces unbreakable. */
export const kmOf = (thousands: number) =>
  `${String(Math.round(thousands * 100) * 10).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0km`;

/** Room left round the path, and round the Earth, whose globe is drawn to scale. */
const ROOM = 1.12;
const GLOBE_ROOM = 1.7;

/**
 * What becomes of it: it goes round, it gets away, it falls in, or gravity is off and it goes
 * straight on.
 */
export type Fate = "round" | "away" | "in" | "straight";

export interface OrbitView {
  readonly orbit: Orbit;
  /** What becomes of it while gravity is left on. */
  readonly fate: Exclude<Fate, "straight">;
  /** How far the drawing reaches. */
  readonly reach: number;
  /** When it goes past the drawing's edge or meets the surface; Infinity when it never does. */
  readonly leaves: number;
}
let newest: { readonly key: string; readonly view: OrbitView } | undefined;
/** The path, and how it is drawn: worked out once for the figure, the graphs and the readings. */
export function viewOf(s: OrbitState): OrbitView {
  const { distance, speed } = startOf(s);
  const key = `${s.round} ${s.star} ${distance} ${speed}`;
  if (newest?.key === key) return newest.view;
  const { metres, seconds, edge } = scaleOf(s);
  const orbit = orbitFrom({ gm: gmOf(s), distance: distance * metres, speed: speed * 1000 });
  const furthest = orbit.furthest / metres;
  const surface = surfaceOf(s);
  const meets = meetsSurface(orbit, surface * metres);
  let leaves = meets === undefined ? Infinity : meets / seconds;
  if (meets === undefined && furthest > edge) {
    const out = (time: number) => {
      const m = orbit.at(time * seconds);
      return Math.hypot(m.x, m.y) / metres;
    };
    // On its way out the distance only grows, up to the furthest point.
    let [lo, hi] = [0, orbit.period ? orbit.period / seconds / 2 : 50];
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (out(mid) < edge) lo = mid;
      else hi = mid;
    }
    leaves = (lo + hi) / 2;
  }
  const view: OrbitView = {
    orbit,
    fate: meets !== undefined ? "in" : orbit.period === undefined ? "away" : "round",
    reach: Math.max(Math.min(edge, furthest * ROOM), s.round === "earth" ? GROUND * GLOBE_ROOM : 0),
    leaves,
  };
  newest = { key, view };
  return view;
}

/** When gravity stopped, if it did before the run was over. */
export const cutOf = (s: OrbitState) =>
  s.cut !== undefined && s.cut < viewOf(s).leaves ? s.cut : undefined;
export const fateOf = (s: OrbitState): Fate =>
  cutOf(s) === undefined ? viewOf(s).fate : "straight";

/** How far it is followed once it goes straight on. */
const beyondOf = (s: OrbitState) =>
  Math.min(scaleOf(s).edge, (3 * viewOf(s).orbit.furthest) / scaleOf(s).metres);

/** When the run is over: it leaves the drawing or meets the surface. Infinity when it goes round. */
export function overAt(s: OrbitState): number {
  const { orbit, leaves } = viewOf(s);
  const cut = cutOf(s);
  if (cut === undefined) return leaves;
  const { metres, seconds } = scaleOf(s);
  const from = orbit.at(cut * seconds);
  const on =
    straightTo(from, surfaceOf(s) * metres, "in") ?? straightTo(from, beyondOf(s) * metres, "out");
  return cut + (on ?? 0) / seconds;
}

function placeOf(s: OrbitState, time: number): OrbitMoment {
  const { orbit } = viewOf(s);
  const { seconds } = scaleOf(s);
  const cut = cutOf(s);
  return cut !== undefined && time > cut
    ? straightOn(orbit.at(cut * seconds), (time - cut) * seconds)
    : orbit.at(time * seconds);
}

export interface OrbitReadings {
  /**
   * Once round, and half the longest and shortest ways across; undefined unless it goes round and
   * round.
   */
  readonly turn: number | undefined;
  readonly halfWidth: number | undefined;
  readonly halfHeight: number | undefined;
  /** From the body in the middle to the focus with nothing in it. */
  readonly empty: number | undefined;
  readonly eccentricity: number;
  /** The nearest and furthest it comes, and its speed there, km/s; Infinity and 0 where it leaves. */
  readonly nearest: number;
  readonly furthest: number;
  readonly nearSpeed: number;
  readonly farSpeed: number;
  /** km/s for a circle from here, and the least that gets away. */
  readonly circle: number;
  readonly escape: number;
}
export function readingsOf(s: OrbitState): OrbitReadings {
  const { orbit: o } = viewOf(s);
  const { metres, seconds } = scaleOf(s);
  const { distance, speed } = startOf(s);
  const round = fateOf(s) === "round" && o.period && o.halfWidth ? o : undefined;
  const [nearest, furthest] = [o.nearest / metres, o.furthest / metres];
  // It moves straight across at both ends, so distance times speed is the same at each.
  const sweep = distance * speed;
  return {
    turn: round && round.period! / seconds,
    halfWidth: round && round.halfWidth! / metres,
    halfHeight: round && halfHeightOf(round.halfWidth!, round.eccentricity) / metres,
    empty: round && fociApart(round.halfWidth!, round.eccentricity) / metres,
    eccentricity: o.eccentricity,
    nearest,
    furthest,
    nearSpeed: sweep / nearest,
    farSpeed: sweep / furthest,
    circle: circularSpeed(gmOf(s), distance * metres) / 1000,
    escape: escapeSpeed(gmOf(s), distance * metres) / 1000,
  };
}

/** As near a circle as an eye can tell: how far it is changes by under 4 parts in 100. */
export const isCircle = (s: OrbitState) =>
  fateOf(s) === "round" && viewOf(s).orbit.eccentricity < 0.02;

/** Its distance, its speed in km/s, and its energy in MJ for each kilogram, at a time. */
export function momentOf(s: OrbitState, time: number) {
  const m = placeOf(s, time);
  const r = Math.hypot(m.x, m.y);
  const v = Math.hypot(m.vx, m.vy);
  const cut = cutOf(s);
  const moving = (v * v) / 2 / 1e6;
  // With no pull there is nothing for it to have climbed against.
  const stored = cut !== undefined && time > cut ? 0 : -gmOf(s) / r / 1e6;
  return {
    distance: r / scaleOf(s).metres,
    speed: v / 1000,
    moving,
    stored,
    total: moving + stored,
  };
}

/** The same, or NaN once the run is over. */
export function trackOf(s: OrbitState, key: keyof ReturnType<typeof momentOf>) {
  const over = overAt(s) + 1e-9;
  return (time: number) => (time > over ? Number.NaN : momentOf(s, time)[key]);
}

/** What the graphs must hold: both ends of the path, or as much of it as the run has. */
export function extremesOf(s: OrbitState) {
  const { orbit, leaves } = viewOf(s);
  const { metres, seconds, edge } = scaleOf(s);
  const half = orbit.period ? orbit.period / seconds / 2 : Infinity;
  const uncut = { ...s, cut: undefined };
  const [a, b] = [momentOf(uncut, 0), momentOf(uncut, Math.min(half, leaves))];
  return {
    distance: cutOf(s) === undefined ? Math.min(edge, orbit.furthest / metres) : beyondOf(s),
    speed: Math.max(a.speed, b.speed),
    stored: Math.min(a.stored, b.stored),
    moving: Math.max(a.moving, b.moving),
  };
}

/** The next of 1, 1.5, 2, 3, 4, 5, 6 or 8 times a power of ten at or above a value. */
export function roof(value: number) {
  const power = 10 ** Math.floor(Math.log10(value));
  return power * ([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((n) => n * power >= value - 1e-9) ?? 10);
}

/** How long the graph is: a turn and a bit, or until the run is over. */
export function spanOf(s: OrbitState) {
  const { orbit, leaves } = viewOf(s);
  const turn = orbit.period ? orbit.period / scaleOf(s).seconds : Infinity;
  return roof(Math.min(leaves * 1.05, turn * 1.25));
}

/**
 * Kepler's third law on its graph: a half-width cubed in the graph's own units, AU³ or (10 000 km)³,
 * and the time once round squared, years² or hours².
 */
const CUBED: Readonly<Record<Round, number>> = { star: ASTRONOMICAL_UNIT, earth: 1e7 };
export const cubeOf = (s: OrbitState, halfWidth: number) =>
  ((halfWidth * scaleOf(s).metres) / CUBED[s.round]) ** 3;
export const keplerLine = (s: OrbitState, to: number): [number, number][] => {
  const slope = ((4 * Math.PI ** 2) / gmOf(s)) * (CUBED[s.round] ** 3 / scaleOf(s).seconds ** 2);
  return [
    [0, 0],
    [to, to * slope],
  ];
};
