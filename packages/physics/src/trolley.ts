/**
 * A trolley on a ramp. SI units, radians; distances down the ramp.
 *
 * The school formula, a = g sin θ, lets it slide with nothing in its way. A real one rolls: its wheels
 * have to be turned as well as moved, which acts as if they weighed more (a disc's share is half its
 * mass), and something always rubs, μ m g cos θ against the motion:
 *
 *   (m + ½ m_w) a = m g sin θ ∓ μ m g cos θ
 *
 * with the friction up the ramp as it goes down and down the ramp as it goes up. Standing still, it
 * stays where tan θ is no more than the friction that holds it. So each stretch of its journey, up and
 * then down, has one steady acceleration of its own.
 *
 * Cross-checked against validation/pa_validation/trolley.py, which steps through its motion.
 */
export interface Trolley {
  /** All of it, with its load and its wheels, kg. */
  readonly mass: number;
  /** Its wheels alone, kg: uniform discs. */
  readonly wheels: number;
  /** Friction as a share of the push of the ramp on it, moving, and holding it still. */
  readonly rubbing: number;
  readonly holding: number;
}
export interface Ramp {
  readonly slope: number;
  readonly g: number;
}

function check({ mass, wheels, rubbing, holding }: Trolley, { slope, g }: Ramp) {
  if (!(mass > 0) || !(wheels >= 0) || wheels > mass)
    throw new RangeError(`a trolley of ${mass} kg cannot have ${wheels} kg of wheels`);
  if (!(rubbing >= 0) || !(holding >= rubbing))
    throw new RangeError("what holds it still is at least what rubs as it moves");
  if (!(slope >= 0 && slope < Math.PI / 2) || !(g > 0))
    throw new RangeError(`no ramp has a slope of ${slope} and gravity of ${g}`);
}

/** Its acceleration down the ramp while it moves down (or, `up`, while it moves up). */
export function trolleyAcceleration(t: Trolley, r: Ramp, up = false): number {
  check(t, r);
  const along = Math.sin(r.slope) + (up ? 1 : -1) * t.rubbing * Math.cos(r.slope);
  return (t.mass * r.g * along) / (t.mass + t.wheels / 2);
}
/** Whether it stays where it is when it is let go from rest. */
export const trolleyStays = (t: Trolley, r: Ramp) => {
  check(t, r);
  return Math.tan(r.slope) <= t.holding;
};

/** Which way it is going: down the ramp, up it, or not at all. */
export type TrolleyWay = "down" | "up" | "still";
/** Every force on it, N. Those along the ramp are positive down it. */
export interface TrolleyForces {
  /** Straight down, and its two parts: along the ramp, and square into it. */
  readonly weight: number;
  readonly along: number;
  readonly into: number;
  /** The ramp's push, square out of it. */
  readonly normal: number;
  /** What rubs, against the motion; standing still, just enough to hold it. */
  readonly friction: number;
  /** The ramp's grip on the wheels, which sets them turning. */
  readonly grip: number;
  /** The most that friction could hold before it slipped. */
  readonly most: number;
  /** All of them together, along the ramp: its mass times its acceleration. */
  readonly resultant: number;
  readonly acceleration: number;
}
export function trolleyForces(t: Trolley, r: Ramp, way: TrolleyWay): TrolleyForces {
  check(t, r);
  const weight = t.mass * r.g;
  const [along, into] = [weight * Math.sin(r.slope), weight * Math.cos(r.slope)];
  const acceleration = way === "still" ? 0 : trolleyAcceleration(t, r, way === "up");
  return {
    weight,
    along,
    into,
    normal: into,
    friction: way === "still" ? -along : (way === "up" ? 1 : -1) * t.rubbing * into,
    grip: 0 - (t.wheels / 2) * acceleration,
    most: t.holding * into,
    resultant: t.mass * acceleration,
    acceleration,
  };
}

export interface TrolleyMoment {
  /** Down the ramp from where distances are measured, m, m/s and m/s². */
  readonly x: number;
  readonly v: number;
  readonly a: number;
}
export interface TrolleyRun {
  at(t: number): TrolleyMoment;
  /** When it stops for good, and how. */
  readonly ends: number;
  readonly how: "bottom" | "top" | "stopped";
  /** When it turned round, if it went up and came back. */
  readonly turns: number | undefined;
}

/**
 * From a push up the ramp of `push` m/s (0 to let it go) at `start`, between a stop at `top` and
 * another at `bottom`.
 */
export function trolleyRun(
  t: Trolley,
  r: Ramp,
  { start, push, top, bottom }: Record<"start" | "push" | "top" | "bottom", number>,
): TrolleyRun {
  check(t, r);
  if (!(top <= start && start <= bottom) || !(push >= 0))
    throw new RangeError("it starts on the ramp, pushed up it or not at all");
  const slowing = trolleyAcceleration(t, r, true);
  const down = trolleyAcceleration(t, r);
  /** How long to go `far` from `speed` with a steady acceleration the same way. */
  const time = (speed: number, a: number, far: number) =>
    far === 0 ? 0 : (2 * far) / (speed + Math.sqrt(Math.max(0, speed ** 2 + 2 * a * far)));

  const rise = push === 0 ? 0 : slowing > 0 ? push ** 2 / (2 * slowing) : Infinity;
  if (rise > start - top) {
    const ends = time(push, -slowing, start - top);
    const at = (s: number): TrolleyMoment => {
      const q = Math.min(s, ends);
      return s >= ends
        ? { x: top, v: 0, a: 0 }
        : { x: start - push * q + (slowing * q * q) / 2, v: -push + slowing * q, a: slowing };
    };
    return { at, ends, how: "top", turns: undefined };
  }
  const still = push / slowing || 0;
  const high = start - rise;
  const stays = trolleyStays(t, r);
  const ends = stays ? still : still + time(0, down, bottom - high);
  const at = (s: number): TrolleyMoment => {
    if (s < still)
      return { x: start - push * s + (slowing * s * s) / 2, v: -push + slowing * s, a: slowing };
    if (stays) return { x: high, v: 0, a: 0 };
    if (s >= ends) return { x: bottom, v: 0, a: 0 };
    const q = s - still;
    return { x: high + (down * q * q) / 2, v: down * q, a: down };
  };
  return {
    at,
    ends,
    how: stays ? "stopped" : "bottom",
    turns: push > 0 && !stays ? still : undefined,
  };
}

/** Its energy, J: moving along with its wheels turning, and stored by its height above `bottom`. */
export function trolleyEnergy(t: Trolley, r: Ramp, now: TrolleyMoment, bottom: number) {
  const moving = ((t.mass + t.wheels / 2) * now.v ** 2) / 2;
  const stored = t.mass * r.g * (bottom - now.x) * Math.sin(r.slope);
  return { moving, stored, total: moving + stored };
}
