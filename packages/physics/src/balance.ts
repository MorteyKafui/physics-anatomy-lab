/**
 * A beam on a knife edge, with loads hung from it. SI units; places are measured from the knife
 * edge with the beam level: `at` along the beam, to the right, and `below` straight down.
 *
 * Each weight turns the beam by its moment, m g × (how far it is to the side of the knife edge). As
 * the beam tilts by θ, right end down, a body at (x, h) is x cos θ − h sin θ to the side, so
 *
 *   I d²θ/dt² = g (cos θ Σ m x − sin θ Σ m h) − c dθ/dt
 *
 * It comes to rest at tan θ = Σ m x / Σ m h: level only where the moments, m x, add up to nothing.
 * What lies below the knife edge brings it back; a beam with its weight above the edge would tip
 * right over, so it is refused. A load hung on a thread pulls from where its thread meets the beam.
 *
 * Cross-checked against validation/pa_validation/balance.py, which knows nothing of moments: it
 * finds the tilt where the weights lie lowest, and swings the beam from its energy.
 */
export interface Hung {
  /** kg. */
  readonly mass: number;
  /** m to the right of the knife edge, along the beam. */
  readonly at: number;
  /** m below it. */
  readonly below: number;
  /** A long body's own moment of inertia about its middle, kg m². */
  readonly spin?: number;
}

/** The moment of a weight about the knife edge, with the beam level: N m, clockwise (to the right). */
export const momentOf = (b: Hung, g: number) => b.mass * g * b.at;

/** The moment of inertia of a thin rod about its middle, kg m². */
export const rodSpin = (mass: number, length: number) => (mass * length * length) / 12;

/** Where several bodies' weight acts as one, along the beam, m. */
export function centreOfGravity(bodies: readonly Hung[]): number {
  const mass = bodies.reduce((sum, b) => sum + b.mass, 0);
  if (!(mass > 0)) throw new RangeError("nothing there has any weight");
  return bodies.reduce((sum, b) => sum + b.mass * b.at, 0) / mass;
}

function sums(bodies: readonly Hung[]) {
  let [turn, back, inertia] = [0, 0, 0];
  for (const b of bodies) {
    turn += b.mass * b.at;
    back += b.mass * b.below;
    inertia += b.mass * (b.at * b.at + b.below * b.below) + (b.spin ?? 0);
  }
  if (!(back > 0))
    throw new RangeError("the weight is not below the knife edge: it would tip over");
  return { turn, back, inertia };
}

/** The tilt it comes to rest at with nothing in its way, rad: positive with the right end down. */
export function restingTilt(bodies: readonly Hung[]): number {
  const { turn, back } = sums(bodies);
  return Math.atan2(turn, back);
}

export interface Tilt {
  /** rad, positive with the right end down. */
  readonly angle: number;
  /** rad/s. */
  readonly rate: number;
}
export interface Stand {
  readonly g: number;
  /** What slows it: a moment for each rad/s, N m s. */
  readonly damping: number;
  /** The pegs that stop it, rad either way, and the share of its speed they give back. */
  readonly stop: number;
  readonly bounce: number;
}

/** How it has tilted `seconds` later. */
export function swing(bodies: readonly Hung[], stand: Stand, from: Tilt, seconds: number): Tilt {
  const { turn, back, inertia } = sums(bodies);
  const pull = (angle: number, rate: number) =>
    (stand.g * (Math.cos(angle) * turn - Math.sin(angle) * back) - stand.damping * rate) / inertia;
  const steps = Math.max(1, Math.ceil(seconds / 0.004));
  const dt = seconds / steps;
  let { angle, rate } = from;
  for (let i = 0; i < steps; i++) {
    const a1 = pull(angle, rate);
    const [r2, a2] = [rate + (a1 * dt) / 2, pull(angle + (rate * dt) / 2, rate + (a1 * dt) / 2)];
    const [r3, a3] = [rate + (a2 * dt) / 2, pull(angle + (r2 * dt) / 2, rate + (a2 * dt) / 2)];
    const [r4, a4] = [rate + a3 * dt, pull(angle + r3 * dt, rate + a3 * dt)];
    angle += ((rate + 2 * r2 + 2 * r3 + r4) * dt) / 6;
    rate += ((a1 + 2 * a2 + 2 * a3 + a4) * dt) / 6;
    if (Math.abs(angle) >= stand.stop) {
      const side = Math.sign(angle);
      angle = side * stand.stop;
      if (rate * side > 0) rate *= -stand.bounce;
    }
  }
  return { angle, rate };
}
