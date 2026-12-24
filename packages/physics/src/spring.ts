/**
 * A load bouncing on a spring that has a mass of its own.
 *
 * The school formula, T = 2π √(m / k), takes the spring to weigh nothing. A real one moves too: its
 * bottom coil as fast as the load, its top not at all. For a uniform spring of stiffness k and mass
 * mₛ, fixed at the top, the displacement along it is a standing wave, and the load m at its end
 * makes the slowest one satisfy
 *
 *   θ tan θ = mₛ / m,     θ = ω √(mₛ / k),     0 < θ < π/2,
 *
 * which is solved here. For a light spring it tends to T = 2π √((m + mₛ/3) / k).
 *
 * The air takes the bounce away slowly: its height falls as e^(−t/τ). Hanging still, the spring is
 * stretched by its load and by half its own weight, (m + mₛ/2) g / k.
 *
 * Two springs alike, end to end, are one uniform spring twice as long: half as stiff, twice as heavy.
 * Side by side they are twice as stiff and twice as heavy. So everything above holds for them too.
 *
 * A magnet that moves along a strip of metal is held back by a force −b v (eddy currents). On what
 * moves, k / ω², that makes the bounce fall as e^(−bt / (2k / ω²)), on top of the air.
 *
 * Cross-checked against validation/pa_validation/spring.py, which builds the spring from many small
 * masses. SI units; x is upward from where the load hangs still. Inputs outside the physical range
 * throw a RangeError.
 */
export interface LoadedSpring {
  /** kg on the end of the spring. */
  readonly load: number;
  /** N/m. */
  readonly stiffness: number;
  /** The spring's own mass, kg; 0 for the school formula's spring. */
  readonly springMass: number;
  /** How long the bounce takes to fall to 1/e of its height, s; Infinity for no air. */
  readonly decay: number;
}

function check(s: LoadedSpring): LoadedSpring {
  for (const key of ["load", "stiffness"] as const)
    if (!(s[key] > 0) || !Number.isFinite(s[key]))
      throw new RangeError(`${key} must be a positive number, got ${s[key]}`);
  if (!(s.springMass >= 0) || !Number.isFinite(s.springMass))
    throw new RangeError(`springMass must be zero or more, got ${s.springMass}`);
  if (!(s.decay > 0)) throw new RangeError(`decay must be positive, got ${s.decay}`);
  return s;
}

/** The school formula's period, s. */
export function springPeriodLight(load: number, stiffness: number): number {
  check({ load, stiffness, springMass: 0, decay: Infinity });
  return 2 * Math.PI * Math.sqrt(load / stiffness);
}

/** With a third of the spring's mass added to the load, s. */
export const springPeriodThird = (load: number, stiffness: number, springMass: number) =>
  springPeriodLight(load + springMass / 3, stiffness);

/** Each spring's rate, worked out once: a run asks for it at every moment. */
const rates = new WeakMap<LoadedSpring, number>();

/** Radians a second, before the air slows it: the root of θ tan θ = mₛ / m. */
export function springRate(s: LoadedSpring): number {
  const had = rates.get(s);
  if (had !== undefined) return had;
  const rate = solveRate(s);
  rates.set(s, rate);
  return rate;
}
function solveRate(s: LoadedSpring): number {
  const { load, stiffness, springMass } = check(s);
  if (springMass === 0) return Math.sqrt(stiffness / load);
  const ratio = springMass / load;
  let [lo, hi] = [0, Math.PI / 2];
  // θ sin θ − ratio cos θ rises from −ratio to π/2 across the range: halve it until it is pinned.
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (mid * Math.sin(mid) < ratio * Math.cos(mid)) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * Math.sqrt(stiffness / springMass);
}

/** The bounce's own rate, slowed very slightly by the air. */
function dampedRate(s: LoadedSpring) {
  const w = springRate(s);
  const slow = 1 / s.decay;
  if (slow >= w) throw new RangeError("the air is too thick for the load to bounce");
  return Math.sqrt(w * w - slow * slow);
}

/** One bounce, s, with the spring's mass and the air. */
export const springPeriod = (s: LoadedSpring) => (2 * Math.PI) / dampedRate(s);

/** Two springs alike, joined: end to end ("series") or side by side ("parallel"). */
export type SpringJoin = "one" | "series" | "parallel";

/** The one uniform spring that two alike make together. The load and the air are not changed. */
export function joinSprings(s: LoadedSpring, join: SpringJoin): LoadedSpring {
  const { stiffness, springMass } = check(s);
  if (join === "one") return s;
  return {
    ...s,
    stiffness: join === "series" ? stiffness / 2 : stiffness * 2,
    springMass: springMass * 2,
  };
}

/** The spring with a drag of −b v on its load as well, b in N s/m. */
export function dragged(s: LoadedSpring, drag: number): LoadedSpring {
  if (!(drag >= 0) || !Number.isFinite(drag))
    throw new RangeError(`drag must be zero or more, got ${drag}`);
  const moving = s.stiffness / springRate(s) ** 2;
  return { ...s, decay: 1 / (1 / s.decay + drag / (2 * moving)) };
}

/** How far a point `part` of the way down the spring moves, for each metre the load does. */
export function springFollows(s: LoadedSpring, part: number): number {
  const angle = springRate(s) * Math.sqrt(s.springMass / s.stiffness);
  return angle === 0 ? part : Math.sin(angle * part) / Math.sin(angle);
}

/**
 * How far the spring stretches with the load hanging still, m; or how much of that is in the top
 * `part` of it, which carries the coils below as well.
 */
export function springStretch(s: LoadedSpring, g: number, part = 1): number {
  const { load, stiffness, springMass } = check(s);
  if (!(g > 0) || !Number.isFinite(g))
    throw new RangeError(`g must be a positive number, got ${g}`);
  return ((load * part + springMass * (part - part ** 2 / 2)) * g) / stiffness;
}

export interface SpringMotion {
  /** Above where it hangs still, m; its speed upward, m/s; and its acceleration, m/s². */
  readonly x: number;
  readonly v: number;
  readonly a: number;
}

/** Where the load is t seconds after it was let go, still, from `pull` metres below its rest. */
export function springMotion(s: LoadedSpring, pull: number, t: number): SpringMotion {
  const w = dampedRate(s);
  const slow = 1 / s.decay;
  const fall = Math.exp(-slow * t);
  const [c, n] = [Math.cos(w * t), Math.sin(w * t)];
  const w0 = w * w + slow * slow;
  const x = -pull * fall * (c + (slow / w) * n);
  const v = pull * fall * (w0 / w) * n;
  return { x, v, a: -w0 * x - 2 * slow * v };
}

/**
 * How hard the spring's bottom end pulls the load up, N: the load's weight while it hangs still, and
 * otherwise what gives it its acceleration and overcomes what holds it back.
 */
export const springPull = (s: LoadedSpring, g: number, { v, a }: SpringMotion) =>
  check(s).load * (g + a + (2 * v) / s.decay);

/**
 * The bounce's energy, J: of movement, and stored by moving away from rest (in the spring and
 * against gravity together, ½ k x²). What moves is the load and its share of the spring, k / ω².
 */
export function springEnergy(s: LoadedSpring, { x, v }: SpringMotion) {
  const w = springRate(s);
  const moving = (0.5 * s.stiffness * v * v) / (w * w);
  const stored = 0.5 * s.stiffness * x * x;
  return { moving, stored, total: moving + stored };
}

export interface SpringShares {
  /** J: of movement, in the stretched spring, of height above the lowest point, and lost as heat. */
  readonly moving: number;
  readonly spring: number;
  readonly height: number;
  readonly heat: number;
  /** All four, which never changes. */
  readonly total: number;
}

/**
 * Where all the energy is, once let go from `pull` metres below rest. Height is counted from there,
 * for the load and the coils that move with it. The spring's own is that of its stretch, coil by
 * coil: at rest each carries the load and the coils below it, g²(m² + m mₛ + mₛ²/3) / 2k.
 * As it moves, coil by coil, it acts as if it were stiffer than k by θ(θ + sin θ cos θ) / 2 sin² θ,
 * about one part in a hundred for a spring nearly as heavy as its load, and with that no share is ever less than nothing.
 */
export function springShares(
  s: LoadedSpring,
  g: number,
  pull: number,
  now: SpringMotion,
): SpringShares {
  const { load: m, stiffness: k, springMass: own } = check(s);
  const angle = springRate(s) * Math.sqrt(own / k);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const follows = angle === 0 ? 0.5 : (1 - cos) / (angle * sin);
  const weight = g * (m + own * follows);
  const rest = (g * g * (m * m + m * own + (own * own) / 3)) / (2 * k);
  const shape = angle === 0 ? 1 : (angle * (angle + sin * cos)) / (2 * sin * sin);
  const energy = springEnergy(s, now);
  const [moving, stored] = [energy.moving * shape, energy.stored * shape];
  const height = weight * (now.x + pull);
  const spring = rest + stored - weight * now.x;
  const first = 0.5 * k * shape * pull * pull;
  return {
    moving,
    spring,
    height,
    heat: first - moving - stored,
    total: rest + first + weight * pull,
  };
}
