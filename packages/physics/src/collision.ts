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
 * The bump itself is taken to be over at once in the run. `bumpPush` looks inside it: the bumpers push
 * back harder the further they are squeezed, F = k x, and as they spring back less hard, F = k x′ ⁄ e²
 * over what is left, which gives back just the share e of the speed. Cross-checked against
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

/** Their speeds after a squeezed spring between them has pushed them apart with all its energy, J. */
export function pushedApart(
  [m1, m2]: readonly [number, number],
  [v1, v2]: readonly [number, number],
  energy: number,
): [number, number] {
  if (!(m1 > 0) || !(m2 > 0)) throw new RangeError(`masses must be positive, got ${m1} and ${m2}`);
  if (!(energy >= 0)) throw new RangeError(`a spring's energy is not less than nothing: ${energy}`);
  const push = Math.sqrt((2 * energy * m1 * m2) / (m1 + m2));
  return [v1 - push / m1, v2 + push / m2];
}

export interface Push {
  /** The push on each, N, `t` seconds after it begins; the same size on both, opposite ways. */
  at(t: number): number;
  /** Its greatest, and when that is, s. */
  readonly most: number;
  readonly when: number;
  /** How long it lasts, s. */
  readonly lasts: number;
  /** Its size over all its time, N s: the momentum one glider gives the other. */
  readonly impulse: number;
}

/** The push between two gliders closing at a speed on bumpers of a stiffness, N/m. */
export function bumpPush(
  [m1, m2]: readonly [number, number],
  closing: number,
  giveBack: number,
  stiffness: number,
): Push {
  if (!(closing >= 0) || !(stiffness > 0))
    throw new RangeError(`they must close on real bumpers, got ${closing} and ${stiffness}`);
  const shared = (m1 * m2) / (m1 + m2);
  const rate = Math.sqrt(stiffness / shared);
  // Each half is a quarter of a swing: in, and then out again e times as long.
  const [when, most] = [Math.PI / 2 / rate, closing * Math.sqrt(stiffness * shared)];
  const lasts = when * (1 + giveBack);
  return {
    at: (t) => {
      if (t < 0 || t > lasts) return 0;
      if (t <= when) return most * Math.sin(rate * t);
      return most * Math.max(0, Math.cos((rate * (t - when)) / giveBack));
    },
    most,
    when,
    lasts,
    impulse: shared * closing * (1 + giveBack),
  };
}

/** The push of a squeezed spring between them, let go: most at once, and a quarter of a swing long. */
export function springPush(
  [m1, m2]: readonly [number, number],
  energy: number,
  stiffness: number,
): Push {
  if (!(energy >= 0) || !(stiffness > 0))
    throw new RangeError(`a real spring is needed, got ${energy} and ${stiffness}`);
  const shared = (m1 * m2) / (m1 + m2);
  const rate = Math.sqrt(stiffness / shared);
  const [most, lasts] = [Math.sqrt(2 * energy * stiffness), Math.PI / 2 / rate];
  return {
    at: (t) => (t < 0 || t > lasts ? 0 : most * Math.cos(rate * t)),
    most,
    when: 0,
    lasts,
    impulse: Math.sqrt(2 * energy * shared),
  };
}

/** Where the two balance, m: it moves steadily whatever they do to each other. */
export const centreOfMass = (
  [m1, m2]: readonly [number, number],
  [x1, x2]: readonly [number, number],
) => (m1 * x1 + m2 * x2) / (m1 + m2);

/**
 * Two gliders tied together at rest, touching, with a squeezed spring of some energy, J, between
 * them. The thread is burnt after `burn` seconds.
 */
export function apartRun(
  { masses }: Pair,
  track: AirTrack,
  start: {
    readonly places: readonly [number, number];
    readonly length: number;
    readonly energy: number;
    readonly burn: number;
  },
): GliderRun {
  const { places, length, energy, burn } = start;
  const pull = track.g * track.tilt;
  const one = glide(masses[0] + masses[1], 2 * track.drag, pull, places[0], 0);
  const tied = one(burn);
  const after = pushedApart(masses, [tied.v, tied.v], energy);
  const c = glide(masses[0], track.drag, pull, tied.x, after[0]);
  const d = glide(masses[1], track.drag, pull, tied.x + length, after[1]);
  const ends =
    burn + first(0, (t) => c(t).x <= track.from || d(t).x >= track.to || c(t).x >= track.to);
  return {
    at: (t) => {
      const s = Math.min(t, ends);
      if (s < burn) {
        const { x, v } = one(s);
        return { x: [x, x + length], v: [v, v] };
      }
      const [m, n] = [c(s - burn), d(s - burn)];
      return { x: [m.x, n.x], v: [m.v, n.v] };
    },
    meets: burn,
    before: [tied.v, tied.v],
    after,
    ends,
  };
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
