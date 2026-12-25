/**
 * Floating and sinking: a level block on a thread, let down into a liquid, and a thin pin that a
 * liquid's surface can hold up although it is denser.
 *
 * The liquid presses more on the bottom of a block than on its top, and the difference is the weight of
 * the liquid it pushes aside (Archimedes). A block less dense than the liquid goes down only until that
 * is its own weight, and then the thread is slack.
 *
 * A pin lying along the surface dents it. The surface pulls up along both of its sides, and the dent
 * itself is liquid pushed aside. `pinHeld` is the most the two can hold for each metre of pin. The
 * dent's shape is exact for a long pin: its edge, sloping at φ, is 2ℓ sin(φ/2) below the level liquid,
 * with ℓ = √(γ/ρg).
 *
 * SI units throughout. Cross-checked against validation/pa_validation/floating.py.
 */
export interface FloatingBlock {
  /** Its level area, m², and its height, m. */
  readonly area: number;
  readonly height: number;
  /** All its mass over all its volume, kg/m³: a hollow block has less than what it is made of. */
  readonly density: number;
}
export interface HungBlock {
  /** Its bottom below the surface, m: less than it was let down, if it floats first. */
  readonly depth: number;
  /** How much of its height is under, m. */
  readonly under: number;
  readonly weight: number;
  readonly upthrust: number;
  /** The pull in the thread: 0 once it floats. */
  readonly pull: number;
  readonly floats: boolean;
}

/** A block let down until its bottom is `down` below the surface, m, or until it floats. */
export function hungBlock(b: FloatingBlock, liquid: number, down: number, g: number): HungBlock {
  const weight = b.density * b.area * b.height * g;
  const draught = (b.height * b.density) / liquid;
  const floats = b.density < liquid && down >= draught;
  const depth = floats ? draught : Math.max(0, down);
  const under = Math.min(depth, b.height);
  const upthrust = floats ? weight : liquid * b.area * under * g;
  return { depth, under, weight, upthrust, pull: floats ? 0 : weight - upthrust, floats };
}

export interface PinOnSurface {
  /** m. */
  readonly radius: number;
  /** The angle at which the liquid meets it, radians. */
  readonly contact: number;
  /** Surface tension, N/m, and the liquid's density, kg/m³. */
  readonly tension: number;
  readonly liquid: number;
}
/** What holds a pin up when it is wet for `wet` radians to each side of its lowest line, N/m. */
function heldAt(p: PinOnSurface, wet: number, g: number): number {
  const slope = p.contact + wet - Math.PI;
  const deep = 2 * Math.sqrt(p.tension / (p.liquid * g)) * Math.sin(slope / 2);
  const surface = 2 * p.tension * Math.sin(slope);
  const aside =
    2 * p.radius * Math.sin(wet) * deep +
    p.radius * p.radius * (wet - Math.sin(wet) * Math.cos(wet));
  return surface + p.liquid * g * aside;
}
/** The most a liquid can hold up of a pin lying on it, for each metre of its length, N/m. */
export function pinHeld(p: PinOnSurface, g: number): number {
  // The most lies between the surface level at the pin and the surface upright there.
  let [low, high] = [
    Math.max(0, Math.PI - p.contact),
    Math.min(Math.PI, 1.5 * Math.PI - p.contact),
  ];
  const n = 400;
  let best = low;
  let most = -Infinity;
  for (let i = 0; i <= n; i += 1) {
    const wet = low + ((high - low) * i) / n;
    const held = heldAt(p, wet, g);
    if (held > most) [most, best] = [held, wet];
  }
  const step = (high - low) / n;
  [low, high] = [Math.max(low, best - step), Math.min(high, best + step)];
  for (let i = 0; i < 60; i += 1) {
    const [a, b] = [low + (high - low) / 3, high - (high - low) / 3];
    if (heldAt(p, a, g) < heldAt(p, b, g)) low = a;
    else high = b;
  }
  return heldAt(p, (low + high) / 2, g);
}
