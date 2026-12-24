/**
 * Two gliders on an air track. SI units; places are of a glider's middle, to the right.
 *
 * As they meet, whatever pushes one pushes the other as hard the other way, so their momentum
 * together, m₁v₁ + m₂v₂, comes out as it went in. How much of the speed they close at comes back as
 * speed they part at is the bumpers' doing, e: 1 gives all of it back, 0 leaves them stuck together.
 *
 *   m₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′      v₂′ − v₁′ = e (v₁ − v₂)
 *
 * Between times the air holds them up and drags on them a little, by an amount that grows with speed,
 * b v; and a track that is not level pulls them along it, m g s, for a slope s:
 *
 *   m dv/dt = m g s − b v
 *
 * The bump itself is taken to be over at once. Cross-checked against
 * validation/pa_validation/collision.py, which gives the gliders real bumpers and steps through it.
 */
export interface Pair {
  /** Left and right, kg. */
  readonly masses: readonly [number, number];
}

/** Their speeds after a bump, for bumpers that give back a share `e` of the speed they close at. */
export function afterBump(
  [m1, m2]: readonly [number, number],
  [v1, v2]: readonly [number, number],
  e: number,
): [number, number] {
  if (!(m1 > 0) || !(m2 > 0)) throw new RangeError(`masses must be positive, got ${m1} and ${m2}`);
  if (!(e >= 0 && e <= 1)) throw new RangeError(`bumpers give back 0 to 1 of a speed, not ${e}`);
  const all = m1 + m2;
  const together = (m1 * v1 + m2 * v2) / all;
  const part = e * (v1 - v2);
  return [together - (m2 / all) * part, together + (m1 / all) * part];
}

export const momentum = (m: number, v: number) => m * v;
export const movingEnergy = (m: number, v: number) => (m * v * v) / 2;

export interface AirTrack {
  /** Where a glider's middle can be, from and to. */
  readonly from: number;
  readonly to: number;
  /** Drag for each m/s of speed, on one glider, N s/m. */
  readonly drag: number;
  /** How far it drops for each metre to the right. */
  readonly tilt: number;
  readonly g: number;
}
export interface GliderRun {
  /** Each glider's place and speed t seconds after they are let go. */
  at(t: number): { readonly x: readonly [number, number]; readonly v: readonly [number, number] };
  /** When they meet, or undefined if one reaches the end of the track first. */
  readonly meets: number | undefined;
  /** Just before and just after, m/s. */
  readonly before: readonly [number, number];
  readonly after: readonly [number, number];
  /** When one first reaches an end, or Infinity if neither ever does. */
  readonly ends: number;
}

/** One body's journey from a place and a speed, with drag and a slope. */
function glide(m: number, drag: number, pull: number, x0: number, v0: number) {
  const k = drag / m;
  return (t: number) => {
    if (k * t < 1e-9) return { x: x0 + v0 * t + (pull * t * t) / 2, v: v0 + pull * t };
    const steady = pull / k;
    const gone = -Math.expm1(-k * t);
    return { x: x0 + steady * t + ((v0 - steady) * gone) / k, v: v0 + (steady - v0) * gone };
  };
}

/** Fine enough to see any crossing of gliders a few metres a second fast, s; and long enough, s. */
const [LOOK, LONGEST] = [0.004, 60];
/** The first time from `t0` that something has happened, to within a rounding. */
function first(t0: number, happened: (t: number) => boolean): number {
  for (let t = t0; t < LONGEST; t += LOOK) {
    if (!happened(t + LOOK)) continue;
    let [lo, hi] = [t, t + LOOK];
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (happened(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  }
  return Infinity;
}

/** Two gliders let go at `places` with `speeds`, `length` long from bumper to bumper. */
export function gliderRun(
  { masses }: Pair,
  track: AirTrack,
  start: {
    readonly places: readonly [number, number];
    readonly speeds: readonly [number, number];
    readonly length: number;
    readonly giveBack: number;
  },
): GliderRun {
  const { places, speeds, length, giveBack } = start;
  if (!(places[1] - places[0] >= length)) throw new RangeError("the gliders start in each other");
  const pull = track.g * track.tilt;
  const before = [0, 1].map((i) => glide(masses[i]!, track.drag, pull, places[i]!, speeds[i]!));
  const [a, b] = [before[0]!, before[1]!];
  const out = (left: number, right: number) => left <= track.from || right >= track.to;
  const TOUCH = 1e-12;
  const met = first(0, (t) => b(t).x - a(t).x <= length + TOUCH);
  // One that starts at an end has not reached it: it has to move there.
  const left0 = first(0, (t) => {
    const [p, q] = [a(t), b(t)];
    return (
      (p.x <= track.from && p.v < 0) || (q.x >= track.to && q.v > 0) || out(p.x + 1e-9, q.x - 1e-9)
    );
  });
  if (!(met < left0)) {
    const still: readonly [number, number] = [speeds[0], speeds[1]];
    return {
      at: (t) => {
        const [p, q] = [a(Math.min(t, left0)), b(Math.min(t, left0))];
        return { x: [p.x, q.x], v: [p.v, q.v] };
      },
      meets: undefined,
      before: still,
      after: still,
      ends: left0,
    };
  }
  const [p, q] = [a(met), b(met)];
  const into: [number, number] = [p.v, q.v];
  const after = afterBump([masses[0], masses[1]], into, giveBack);
  // Stuck together they are one body, with two gliders' drag.
  const stuck = giveBack === 0;
  const one = glide(masses[0] + masses[1], 2 * track.drag, pull, p.x, after[0]);
  const c = stuck ? one : glide(masses[0], track.drag, pull, p.x, after[0]);
  const d = stuck
    ? (t: number) => ({ x: one(t).x + length, v: one(t).v })
    : glide(masses[1], track.drag, pull, q.x, after[1]);
  const ends = met + first(0, (t) => out(c(t).x, d(t).x));
  return {
    at: (t) => {
      const s = Math.min(t, ends);
      const [m, n] = s < met ? [a(s), b(s)] : [c(s - met), d(s - met)];
      return { x: [m.x, n.x], v: [m.v, n.v] };
    },
    meets: met,
    before: into,
    after,
    ends,
  };
}
