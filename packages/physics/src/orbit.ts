/**
 * A planet and its star, pulled together by gravity alone.
 *
 * Each pulls the other with G M m / r², so the planet's place seen from the star moves as if the star
 * were fixed and weighed as much as both: r″ = −G (M + m) r / |r|³. The path is a circle, an ellipse, a
 * parabola or a hyperbola. School's form of Kepler's third law, T² = 4π² a³ / G M, leaves the planet's
 * own mass out.
 *
 * Here the planet starts a distance r₀ away moving straight across with speed v₀, so it starts at the
 * nearest or furthest point of its path. Where it is later comes from the universal form of Kepler's
 * equation (Stumpff's functions), one formula for every kind of path.
 *
 * The same holds for a satellite round the Earth. Both end where the body in the middle has its
 * surface; air is left out, so a satellite that comes low is not slowed by it.
 *
 * Cross-checked against validation/pa_validation/orbit.py, which moves both bodies step by step.
 * SI units; x from the star towards where the planet starts, y the way it starts moving.
 */

/** The Sun's mass times G, m³/s² (IAU 2015 nominal), and G (CODATA 2022). */
export const SUN_GM = 1.3271244e20;
export const GRAVITATION = 6.6743e-11;
/** The astronomical unit, m (IAU 2012, exact), and the Julian year, s. */
export const ASTRONOMICAL_UNIT = 149597870700;
export const YEAR = 365.25 * 86400;
/** Masses in Suns, from the IAU 2015 nominal values of G M. */
export const EARTH_IN_SUNS = 3.986004e14 / SUN_GM;
export const JUPITER_IN_SUNS = 1.2668653e17 / SUN_GM;
/**
 * The Earth's mass times G, m³/s², its radius at the equator, m (IAU 2015 nominal), and how long it
 * takes to turn once against the stars, s (IERS: 23 h 56 min 4.1 s).
 */
export const EARTH_GM = 3.986004e14;
export const EARTH_RADIUS = 6.3781e6;
export const EARTH_TURN = 86164.1;
/** The Moon's mass in Earths, from G M = 4.9028 × 10¹² m³/s² (NASA Moon Fact Sheet). */
export const MOON_IN_EARTHS = 4.9028e12 / EARTH_GM;
/** The Sun's radius, m (IAU 2015 nominal). */
export const SUN_RADIUS = 6.957e8;
const LIGHT = 299792458;

export interface OrbitStart {
  /** G times the two masses together, m³/s². */
  readonly gm: number;
  /** m and m/s, at right angles. */
  readonly distance: number;
  readonly speed: number;
}
export interface OrbitMoment {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
}
export interface Orbit {
  /** 0 for a circle, under 1 for an ellipse, 1 or more for a path that never comes back. */
  readonly eccentricity: number;
  /** Half the longest way across, m, and once round, s; undefined where it never comes back. */
  readonly halfWidth: number | undefined;
  readonly period: number | undefined;
  /** m: the nearest it comes, and the furthest (Infinity where it never comes back). */
  readonly nearest: number;
  readonly furthest: number;
  /** Where it is t seconds after the start. */
  at(t: number): OrbitMoment;
}

/** Stumpff's C and S: cosine and sine, or their hyperbolic twins, joined smoothly at zero. */
function stumpff(z: number): readonly [number, number] {
  if (Math.abs(z) < 1e-3) return [1 / 2 - z / 24 + (z * z) / 720, 1 / 6 - z / 120 + (z * z) / 5040];
  const s = Math.sqrt(Math.abs(z));
  return z > 0
    ? [(1 - Math.cos(s)) / z, (s - Math.sin(s)) / (s * z)]
    : [(1 - Math.cosh(s)) / z, (s - Math.sinh(s)) / (s * z)];
}

export function orbitFrom({ gm, distance: r0, speed: v0 }: OrbitStart): Orbit {
  for (const [name, v] of [
    ["gm", gm],
    ["distance", r0],
    ["speed", v0],
  ] as const)
    if (!(v > 0) || !Number.isFinite(v))
      throw new RangeError(`${name} must be a positive number, got ${v}`);
  /** v₀² against a circular orbit's: 1 for a circle, 2 to just get away. */
  const share = (v0 * v0 * r0) / gm;
  const eccentricity = Math.abs(share - 1);
  const bound = share < 2;
  /** 1 / a: positive for an ellipse, zero for a parabola, negative beyond. */
  const alpha = (2 - share) / r0;
  const halfWidth = bound ? 1 / alpha : undefined;
  const period = halfWidth && 2 * Math.PI * Math.sqrt(halfWidth ** 3 / gm);
  const other = bound ? (share * r0) / (2 - share) : Infinity;
  const root = Math.sqrt(gm);
  /** Seconds to reach χ, times √GM: it only ever rises. */
  const time = (chi: number) => {
    const [, s] = stumpff(alpha * chi * chi);
    return (1 - alpha * r0) * chi ** 3 * s + r0 * chi;
  };
  return {
    eccentricity,
    halfWidth,
    period,
    nearest: Math.min(r0, other),
    furthest: Math.max(r0, other),
    at(t) {
      // Whole turns are taken off, never added on: near escape a period is so long that adding it
      // would round the time inside it away.
      const part = period ? t % period : t;
      const turned = period && part < 0 ? part + period : part;
      if (turned === 0) return { x: r0, y: 0, vx: 0, vy: v0 };
      const want = root * turned;
      // χ grows at 1 / r, so never faster than at the nearest point.
      let hi = want / Math.min(r0, other);
      let lo = 0;
      for (let i = 0; i < 80; i++) {
        const mid = (lo + hi) / 2;
        if (time(mid) < want) lo = mid;
        else hi = mid;
      }
      const chi = (lo + hi) / 2;
      const [c, s] = stumpff(alpha * chi * chi);
      const f = 1 - ((chi * chi) / r0) * c;
      const g = turned - (chi ** 3 * s) / root;
      const [x, y] = [f * r0, g * v0];
      const r = Math.hypot(x, y);
      const df = (root / (r * r0)) * chi * (alpha * chi * chi * s - 1);
      const dg = 1 - ((chi * chi) / r) * c;
      return { x, y, vx: df * r0, vy: dg * v0 };
    },
  };
}

/** The speed for a circle, and the least that never comes back, m/s. */
export const circularSpeed = (gm: number, distance: number) => Math.sqrt(gm / distance);
export const escapeSpeed = (gm: number, distance: number) => Math.sqrt((2 * gm) / distance);

/** Once round, s, by Kepler's third law with `gm` as the mass that counts. */
export const keplerPeriod = (gm: number, halfWidth: number) =>
  2 * Math.PI * Math.sqrt(halfWidth ** 3 / gm);

/**
 * How far Einstein's gravity turns a closed path each time round, radians: 6π G M / c² a (1 − e²).
 */
export const orbitAdvance = (gm: number, halfWidth: number, eccentricity: number) =>
  (6 * Math.PI * gm) / (LIGHT * LIGHT * halfWidth * (1 - eccentricity * eccentricity));

/**
 * A star's radius, m, from its mass in Suns: as M^0.8, the usual rough rule for stars near the Sun's
 * mass. It only decides where something falling in stops.
 */
export const starRadius = (suns: number) => SUN_RADIUS * suns ** 0.8;

/** The pull between two masses a distance apart, N. */
export const gravityPull = (big: number, small: number, distance: number) =>
  (GRAVITATION * big * small) / distance ** 2;

/** Half the shortest way across a closed path, m, and how far its foci are apart. */
export const halfHeightOf = (halfWidth: number, eccentricity: number) =>
  halfWidth * Math.sqrt(1 - eccentricity ** 2);
export const fociApart = (halfWidth: number, eccentricity: number) => 2 * halfWidth * eccentricity;

/**
 * When it first meets the surface of the body in the middle, s after the start, or undefined where it
 * always misses. It starts outside, so it falls only from the furthest point of its path.
 */
export function meetsSurface(orbit: Orbit, radius: number): number | undefined {
  if (orbit.nearest > radius || orbit.period === undefined) return undefined;
  // From the furthest point to the nearest the distance only shrinks.
  let [lo, hi] = [0, orbit.period / 2];
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const m = orbit.at(mid);
    if (Math.hypot(m.x, m.y) > radius) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** With no pull at all it goes straight on at the speed it has: where it is t seconds later. */
export const straightOn = (from: OrbitMoment, t: number): OrbitMoment => ({
  ...from,
  x: from.x + from.vx * t,
  y: from.y + from.vy * t,
});

/** Seconds of going straight on until it is `distance` from the middle, on its way in or out. */
export function straightTo(
  from: OrbitMoment,
  distance: number,
  way: "in" | "out",
): number | undefined {
  const speed = from.vx ** 2 + from.vy ** 2;
  const along = from.x * from.vx + from.y * from.vy;
  const inside = along ** 2 - speed * (from.x ** 2 + from.y ** 2 - distance ** 2);
  if (inside < 0) return undefined;
  const t = (-along + (way === "out" ? 1 : -1) * Math.sqrt(inside)) / speed;
  return t >= 0 ? t : undefined;
}
