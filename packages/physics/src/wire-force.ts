/**
 * The force on a straight wire that carries a current between two block magnets, as a current balance
 * weighs it.
 *
 * The simple formula F = BIL sin θ takes the field to be the same all along the wire. Two blocks with
 * unlike poles facing have a field that is nearly even between them, bulges out past their edges, and
 * fades. A block magnetised evenly acts as two sheets of magnetic charge, one on each pole face, with
 * a density of Bᵣ (the remanence); the field of a rectangular sheet is known exactly, so the force is
 * one integral along the wire: F = I ∫ (dl × B).
 *
 * x is along the pole faces, y across the gap from the north face to the south one, z up; the middle of
 * the gap is the origin. The wire lies level through it, turned from the x axis. Its two uprights carry
 * the current down and up again: they are pushed sideways only, so the balance does not feel them.
 *
 * Metres, tesla, amperes, newtons. Cross-checked against validation/pa_validation/wire_force.py.
 */

export interface PoleMagnets {
  /** Along the pole faces, up them, and each magnet's depth away from the gap, m. */
  readonly length: number;
  readonly height: number;
  readonly depth: number;
  readonly gap: number;
  /** Bᵣ of the magnets, T. */
  readonly remanence: number;
}
export interface FieldVector {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The field of the magnets anywhere outside them, T. */
export function magnetField(m: PoleMagnets, x: number, y: number, z: number): FieldVector {
  const [a, b] = [m.length / 2, m.height / 2];
  const [near, far] = [m.gap / 2, m.gap / 2 + m.depth];
  let [bx, by, bz] = [0, 0, 0];
  // North faces the gap at −near, and its other end is a south sheet; the other magnet the same way.
  for (const [at, sign] of [
    [-far, -1],
    [-near, 1],
    [near, -1],
    [far, 1],
  ] as const) {
    const dy = y - at;
    for (const i of [-1, 1])
      for (const k of [-1, 1]) {
        const [u, w] = [x - i * a, z - k * b];
        const r = Math.hypot(u, dy, w);
        const s = sign * i * k;
        // atan2 keeps the right branch on both sides of the sheet; on it, its two faces cancel.
        if (dy !== 0) by += s * Math.atan2(u * w, dy * r);
        bx -= s * Math.log(r + w);
        bz -= s * Math.log(r + u);
      }
  }
  const c = m.remanence / (4 * Math.PI);
  return { x: bx * c, y: by * c, z: bz * c };
}

/** Gauss–Legendre with 8 points on −1 to 1. */
const POINTS = [
  [0.1834346424956498, 0.362683783378362],
  [0.525532409916329, 0.3137066458778873],
  [0.7966664774136267, 0.2223810344533745],
  [0.9602898564975363, 0.1012285362903763],
] as const;
const PIECES = 6;

/**
 * The upward force on the wire, N, for a current along it. `angle` is between the wire and the field,
 * π/2 when it lies along the pole faces. The magnets, and the balance under them, feel the same force
 * the other way.
 */
export function wireForce(m: PoleMagnets, wire: number, current: number, angle: number): number {
  // Along the wire: (sin θ, cos θ). (dl × B) upward is dlₓ·B_y − dl_y·Bₓ.
  const [along, across] = [Math.sin(angle), Math.cos(angle)];
  const half = wire / PIECES / 2;
  let sum = 0;
  for (let p = 0; p < PIECES; p += 1) {
    const middle = -wire / 2 + (2 * p + 1) * half;
    for (const [at, weight] of POINTS)
      for (const side of [-1, 1]) {
        const s = middle + side * at * half;
        const b = magnetField(m, s * along, s * across, 0);
        sum += weight * half * (along * b.y - across * b.x);
      }
  }
  return current * sum;
}

/** F = BIL sin θ, with the field as it is in the middle of the gap. */
export const straightForce = (field: number, current: number, wire: number, angle: number) =>
  field * current * wire * Math.sin(angle);
