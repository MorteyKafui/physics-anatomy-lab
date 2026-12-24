/**
 * A ball launched into the air, with the air.
 *
 * Without it the path is the school parabola: x = u cos θ t, y = h + u sin θ t − ½ g t². The air
 * does three things to a ball of mass m and volume V in air of density ρ:
 *
 *   drag       ½ ρ C A v², against the motion (C is about 0.47 for a smooth ball at these speeds);
 *   lifts it   by the weight of the air it pushes aside, ρ V g;
 *   goes with  it: speeding the ball up means speeding up half that much air as well, ½ ρ V.
 *
 *   (m + ½ ρ V) dv/dt = −(m − ρ V) g ŷ − ½ ρ C A |v| v
 *
 * There is no formula for the result, so it is worked out in small steps (fourth-order Runge–Kutta)
 * until the ball lands. With no air the steps give the parabola exactly.
 *
 * Cross-checked against validation/pa_validation/projectile.py. SI units; x along the ground, y up.
 */

/** Density of dry air at 20 °C and one atmosphere, kg/m³ (ISO 2533's gas law). */
export const AIR_DENSITY = 1.204;
/** Drag coefficient of a smooth ball for Reynolds numbers from about 10³ to 2 × 10⁵. */
export const BALL_DRAG = 0.47;

export interface Ball {
  /** kg. */
  readonly mass: number;
  /** m across. */
  readonly diameter: number;
}
export interface Launch {
  readonly ball: Ball;
  /** m/s as it leaves. */
  readonly speed: number;
  /** Above level, radians. */
  readonly angle: number;
  /** Of the ball's middle above where it lands, m. */
  readonly height: number;
  readonly g: number;
  /** Density of the air, kg/m³; 0 for none. */
  readonly air: number;
}
export interface FlightMoment {
  readonly t: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
}
export interface Flight {
  /** Where the ball is t seconds after it leaves; it stays where it lands. */
  at(t: number): FlightMoment;
  readonly landing: FlightMoment;
  /** The highest it goes. */
  readonly top: FlightMoment;
}

const STEP = 0.005;
/** Longer than anything here can stay up. */
const LONGEST = 600;

function check(l: Launch) {
  for (const [name, v] of [
    ["mass", l.ball.mass],
    ["diameter", l.ball.diameter],
    ["speed", l.speed],
    ["g", l.g],
  ] as const)
    if (!(v > 0) || !Number.isFinite(v))
      throw new RangeError(`${name} must be a positive number, got ${v}`);
  if (!(l.height >= 0)) throw new RangeError(`height must be zero or more, got ${l.height}`);
  if (!(l.air >= 0)) throw new RangeError(`air must be zero or more, got ${l.air}`);
  if (!(Math.abs(l.angle) <= Math.PI / 2))
    throw new RangeError(`angle must be within a right angle of level, got ${l.angle}`);
}

/** What the air does to a ball: the drag's share of v², and what is left of gravity. */
function airOn({ ball, g, air }: Launch, drag: boolean) {
  const r = ball.diameter / 2;
  const pushed = air * (4 / 3) * Math.PI * r ** 3;
  if (pushed >= ball.mass) throw new RangeError("the ball is lighter than the air it is in");
  const moving = ball.mass + pushed / 2;
  return {
    k: drag ? (0.5 * air * BALL_DRAG * Math.PI * r * r) / moving : 0,
    g: ((ball.mass - pushed) * g) / moving,
  };
}

/** Works the flight out. `drag: false` keeps the air's lift and leaves its drag out. */
export function fly(launch: Launch, { drag = true } = {}): Flight {
  check(launch);
  return work(launch, drag);
}

/** A ball let go from rest, so that it only falls; `height` is of its middle above where it lands. */
export function dropBall(fall: Pick<Launch, "ball" | "height" | "g" | "air">): Flight {
  const launch = { ...fall, speed: 0, angle: 0 };
  // Any speed at all passes the check of the rest.
  check({ ...launch, speed: 1 });
  return work(launch, true);
}

export interface FlightForces {
  /** N: gravity, the air's push upward for the room the ball takes, and its drag along and up. */
  readonly weight: number;
  readonly lift: number;
  readonly drag: { readonly x: number; readonly y: number };
  /** m/s², along and up. */
  readonly acceleration: { readonly x: number; readonly y: number };
}

/** What acts on the ball at a moment of its flight, and how its velocity changes. */
export function forcesInFlight(launch: Launch, { vx, vy }: FlightMoment): FlightForces {
  check(launch);
  const { k, g } = airOn(launch, true);
  const { mass, diameter } = launch.ball;
  const v = Math.hypot(vx, vy);
  const push = 0.5 * launch.air * BALL_DRAG * Math.PI * (diameter / 2) ** 2 * v;
  return {
    weight: mass * launch.g,
    lift: launch.air * (Math.PI / 6) * diameter ** 3 * launch.g,
    drag: { x: -push * vx, y: -push * vy },
    acceleration: { x: -k * v * vx, y: -g - k * v * vy },
  };
}

/**
 * The first moment two things are within `reach` of each other, s, up to `until`; undefined if they
 * never are. `reach` is the sum of their radii, for two balls that touch.
 */
export function firstMeeting(
  one: (t: number) => { readonly x: number; readonly y: number },
  other: (t: number) => { readonly x: number; readonly y: number },
  reach: number,
  until: number,
): number | undefined {
  const apart = (t: number) => {
    const [a, b] = [one(t), other(t)];
    return Math.hypot(a.x - b.x, a.y - b.y) - reach;
  };
  const steps = Math.ceil(until / 0.001);
  for (let i = 0; i <= steps; i++) {
    let hi = (until * i) / steps;
    if (apart(hi) > 0) continue;
    let lo = Math.max(0, hi - until / steps);
    for (let n = 0; n < 40; n++) {
      const mid = (lo + hi) / 2;
      if (apart(mid) > 0) lo = mid;
      else hi = mid;
    }
    return hi;
  }
  return undefined;
}

function work(launch: Launch, drag: boolean): Flight {
  const { k, g } = airOn(launch, drag);
  type V = readonly [x: number, y: number, vx: number, vy: number];
  const rate = ([, , vx, vy]: V): V => {
    const v = Math.hypot(vx, vy);
    return [vx, vy, -k * v * vx, -g - k * v * vy];
  };
  const add = (a: V, b: V, by: number): V => [
    a[0] + b[0] * by,
    a[1] + b[1] * by,
    a[2] + b[2] * by,
    a[3] + b[3] * by,
  ];
  const onward = (s: V, h: number): V => {
    const a = rate(s);
    const b = rate(add(s, a, h / 2));
    const c = rate(add(s, b, h / 2));
    const d = rate(add(s, c, h));
    return add(add(add(add(s, a, h / 6), b, h / 3), c, h / 3), d, h / 6);
  };
  const states: V[] = [
    [
      0,
      launch.height,
      launch.speed * Math.cos(launch.angle),
      launch.speed * Math.sin(launch.angle),
    ],
  ];
  while (states.length * STEP < LONGEST) {
    const next = onward(states.at(-1)!, STEP);
    states.push(next);
    if (next[1] < 0) break;
  }
  if (states.at(-1)![1] >= 0) throw new RangeError("the ball does not come down");
  const moment = (t: number): FlightMoment => {
    const i = Math.min(states.length - 1, Math.floor(t / STEP));
    const [x, y, vx, vy] = onward(states[i]!, t - i * STEP);
    return { t, x, y, vx, vy };
  };
  /** The time in a step where `high` turns false, halved until it is pinned. */
  const turn = (from: number, high: (m: FlightMoment) => boolean) => {
    let [lo, hi] = [from, from + STEP];
    for (let i = 0; i < 48; i++) {
      const mid = (lo + hi) / 2;
      if (high(moment(mid))) lo = mid;
      else hi = mid;
    }
    return moment((lo + hi) / 2);
  };
  const last = turn((states.length - 2) * STEP, (m) => m.y > 0);
  const landing = { ...last, y: 0 };
  const falling = states.findIndex((s) => s[3] <= 0);
  const top = falling <= 0 ? moment(0) : turn((falling - 1) * STEP, (m) => m.vy > 0);
  return {
    at: (t) => (t >= landing.t ? landing : moment(Math.max(0, t))),
    landing,
    top: top.t > landing.t ? landing : top,
  };
}

/** The school formula's range from a height, with no air, m. */
export function rangeNoAir(speed: number, angle: number, height: number, g: number): number {
  const up = speed * Math.sin(angle);
  return ((speed * Math.cos(angle)) / g) * (up + Math.sqrt(up * up + 2 * g * height));
}
