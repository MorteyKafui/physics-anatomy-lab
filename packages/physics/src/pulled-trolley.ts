/**
 * A trolley on a level track, pulled by a thread that runs over a pulley to a hanging mass. SI units;
 * distances along the track, toward the pulley.
 *
 * The thread makes the two of them one: whatever the trolley's speed, the hanging mass falls at it. So
 * the weight of the hanging mass has both to move, and the trolley's wheels to turn, against what rubs:
 *
 *   (M + ½ m_w + m) a = m g − μ M g
 *
 * The thread pulls with less than the hanging weight, T = m (g − a), because some of that weight goes
 * into the hanging mass's own fall. When it lands the thread goes slack: nothing pulls any more, and
 * the trolley goes on at the speed it has, slowed only by what rubs. The thread and the pulley are
 * light and the pulley turns freely.
 *
 * Cross-checked against validation/pa_validation/pulled_trolley.py, which has an equation for each
 * body and steps through the motion.
 */
import type { Trolley, TrolleyRun } from "./trolley";

export interface Pull {
  /** What hangs from the thread, kg, and gravity, m/s². */
  readonly hanging: number;
  readonly g: number;
}

function check({ mass, wheels, rubbing, holding }: Trolley, { hanging, g }: Pull) {
  if (!(mass > 0) || !(wheels >= 0) || wheels > mass)
    throw new RangeError(`a trolley of ${mass} kg cannot have ${wheels} kg of wheels`);
  if (!(rubbing >= 0) || !(holding >= rubbing))
    throw new RangeError("what holds it still is at least what rubs as it moves");
  if (!(hanging >= 0) || !(g > 0))
    throw new RangeError(`nothing hangs with ${hanging} kg in a gravity of ${g}`);
}

/** Whether friction holds it, though the thread pulls. */
export const pulledStays = (t: Trolley, p: Pull) => {
  check(t, p);
  return p.hanging <= t.holding * t.mass;
};

export interface PulledForces {
  /** The weight of the hanging mass, N, and what is left of it to pull the trolley, by the thread. */
  readonly weight: number;
  readonly tension: number;
  /** What rubs, against the motion; standing still, as much as the thread pulls. */
  readonly friction: number;
  /** The most that friction could hold, standing still. */
  readonly most: number;
  /** The weight of the trolley with what is on it, which the track holds up. */
  readonly load: number;
  /** Both of them, m/s². */
  readonly acceleration: number;
}
/** While the thread pulls: `still`, held by friction, or moving. */
export function pulledForces(t: Trolley, p: Pull): PulledForces {
  const still = pulledStays(t, p);
  const [weight, load] = [p.hanging * p.g, t.mass * p.g];
  const most = t.holding * load;
  if (still) return { weight, tension: weight, friction: weight, most, load, acceleration: 0 };
  const friction = t.rubbing * load;
  const acceleration = (weight - friction) / (t.mass + t.wheels / 2 + p.hanging);
  return {
    weight,
    tension: p.hanging * (p.g - acceleration),
    friction,
    most,
    load,
    acceleration,
  };
}
/** How quickly it slows once nothing pulls it, m/s². */
export const coastingLoss = (t: Trolley, p: Pull) => {
  check(t, p);
  return (t.rubbing * t.mass * p.g) / (t.mass + t.wheels / 2);
};

export interface PulledRun extends TrolleyRun {
  /** When the hanging mass lands, s, if it does before the trolley has stopped; and how fast it was. */
  readonly lands: number | undefined;
  readonly fastest: number;
}
/** Let go at `start`: the hanging mass lands when the trolley is at `landing`, and it stops at `bottom`. */
export function pulledRun(
  t: Trolley,
  p: Pull,
  { start, landing, bottom }: Record<"start" | "landing" | "bottom", number>,
): PulledRun {
  if (!(start < landing && landing < bottom))
    throw new RangeError("the hanging mass lands after it starts, and before the end of the track");
  const { acceleration: a } = pulledForces(t, p);
  if (a <= 0)
    return {
      at: () => ({ x: start, v: 0, a: 0 }),
      ends: 0,
      how: "stopped",
      turns: undefined,
      lands: undefined,
      fastest: 0,
    };
  const lands = Math.sqrt((2 * (landing - start)) / a);
  const fastest = a * lands;
  const loss = coastingLoss(t, p);
  const left = bottom - landing;
  const reach = loss > 0 ? fastest ** 2 / (2 * loss) : Infinity;
  const stops = reach <= left;
  const coasts = stops
    ? fastest / loss
    : (2 * left) / (fastest + Math.sqrt(fastest ** 2 - 2 * loss * left));
  const ends = lands + coasts;
  return {
    at: (time) => {
      if (time < lands) return { x: start + (a * time ** 2) / 2, v: a * time, a };
      if (time >= ends) return { x: stops ? landing + reach : bottom, v: 0, a: 0 };
      const q = time - lands;
      return { x: landing + fastest * q - (loss * q * q) / 2, v: fastest - loss * q, a: 0 - loss };
    },
    ends,
    how: stops ? "stopped" : "bottom",
    turns: undefined,
    lands,
    fastest,
  };
}

/** Their energy at a moment, J: both moving, and stored by the hanging mass above where it lands. */
export function pulledEnergy(
  t: Trolley,
  p: Pull,
  now: { readonly x: number; readonly v: number },
  landing: number,
) {
  const falling = now.x < landing;
  const moving = ((t.mass + t.wheels / 2 + (falling ? p.hanging : 0)) * now.v ** 2) / 2;
  const stored = falling ? p.hanging * p.g * (landing - now.x) : 0;
  return { moving, stored, total: moving + stored };
}
