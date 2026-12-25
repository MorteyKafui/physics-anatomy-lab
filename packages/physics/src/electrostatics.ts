/**
 * The electric field round charged metal spheres, and between two charged plates.
 *
 * Spheres. The simple formulas treat each as a point: E = kQ/r² and V = kQ/r. That is exact for one
 * sphere alone. Near another, the charge on each moves over its surface until the metal is all at one
 * potential. The method of images gives that exactly: a charge q outside a sphere of radius R, a
 * distance D from its centre, is answered by −qR/D at the inverse point R²/D from the centre. Each image
 * is itself outside the other spheres, so it is answered in turn, by less each time. The spheres are
 * insulated, so what is at each centre is then chosen to leave each with the charge that was put on it.
 *
 * Plates. Two long, thin plates seen end on, at +V/2 and −V/2. Their charge crowds toward the edges;
 * it is found by cutting each plate into strips, finer near the edges, and asking for one potential
 * all along it. In the middle this comes to E = V/d; past the edges it does not.
 *
 * Metres, coulombs, volts. Cross-checked against validation/pa_validation/electrostatics.py.
 */

/** The permittivity of free space, F/m, which is air's within 0.06%. */
export const EPSILON_0 = 8.8541878188e-12;
/** Coulomb's constant, N m²/C². */
export const COULOMB = 1 / (4 * Math.PI * EPSILON_0);

export interface PointCharge {
  readonly x: number;
  readonly y: number;
  /** C. */
  readonly q: number;
}

export interface FieldAt {
  /** V/m. */
  readonly ex: number;
  readonly ey: number;
  /** V, taking far away as 0. */
  readonly v: number;
}

/** The field of point charges in the plane they lie in. */
export function pointField(charges: readonly PointCharge[], x: number, y: number): FieldAt {
  let [ex, ey, v] = [0, 0, 0];
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy;
    const r = Math.sqrt(r2);
    const each = c.q / r;
    v += each;
    ex += (each * dx) / r2;
    ey += (each * dy) / r2;
  }
  return { ex: ex * COULOMB, ey: ey * COULOMB, v: v * COULOMB };
}

export interface Conductors {
  readonly radius: number;
  readonly spheres: readonly PointCharge[];
  /** Everything that stands for the charge on each sphere: its own at the centre, and its images. */
  readonly inside: readonly (readonly PointCharge[])[];
  readonly all: readonly PointCharge[];
}

interface Image extends PointCharge {
  readonly of: number;
}

/** The images of one round together, as a share of the charge they answer, when there are enough. */
const ENOUGH = 1e-7;
/** Spheres so close that their images do not die away within this many rounds are refused. */
const ROUNDS = 150;
/**
 * With two spheres each image has one of its own. With three it has two, and theirs four, but they fall
 * ever closer together: those of one round in one small square, this share of a radius wide, are put
 * together at the middle of their charge, which moves the field by less than 1 part in 1000.
 */
const SQUARE = 0.04;

/** Puts a charge in its square, at the middle of what is there: all of one sign. */
function gather(squares: Map<string, Image>, key: string, c: Image): void {
  const had = squares.get(key);
  if (!had) return void squares.set(key, c);
  const q = had.q + c.q;
  const share = c.q / q;
  squares.set(key, {
    x: had.x + (c.x - had.x) * share,
    y: had.y + (c.y - had.y) * share,
    q,
    of: c.of,
  });
}

/** A charge of 1 at one sphere's centre, and every image of it in the others, and theirs. */
function imagesOf(spheres: readonly PointCharge[], radius: number, from: number): Image[] {
  const wide = SQUARE * radius;
  const squareOf = (x: number, y: number, of: number) =>
    spheres.length > 2 ? `${of} ${Math.round(x / wide)} ${Math.round(y / wide)}` : `${of} ${x}`;
  let round: Image[] = [{ x: spheres[from]!.x, y: spheres[from]!.y, q: 1, of: from }];
  /** Rounds are of one sign in turn, so those of one sign can share squares too. */
  const all = new Map<string, Image>([["centre", round[0]!]]);
  for (let n = 0; round.reduce((sum, c) => sum + Math.abs(c.q), 0) > ENOUGH; n += 1) {
    if (n === ROUNDS) throw new RangeError("the spheres are too close together");
    const squares = new Map<string, Image>();
    for (const c of round)
      for (const [of, s] of spheres.entries()) {
        if (of === c.of) continue;
        const [dx, dy] = [c.x - s.x, c.y - s.y];
        const d2 = dx * dx + dy * dy;
        const q = (-c.q * radius) / Math.sqrt(d2);
        const to = (radius * radius) / d2;
        gather(squares, squareOf(dx * to, dy * to, of), {
          x: s.x + dx * to,
          y: s.y + dy * to,
          q,
          of,
        });
      }
    round = [...squares.values()];
    for (const c of round) {
      const s = spheres[c.of]!;
      gather(all, `${n % 2} ${squareOf(c.x - s.x, c.y - s.y, c.of)}`, c);
    }
  }
  return [...all.values()];
}

/** Insulated metal spheres of one radius, each with its own charge. They may not touch. */
export function chargedSpheres(spheres: readonly PointCharge[], radius: number): Conductors {
  for (const [i, a] of spheres.entries())
    for (const b of spheres.slice(i + 1))
      if (!(Math.hypot(a.x - b.x, a.y - b.y) > 2 * radius))
        throw new RangeError("two spheres may not touch");
  const trees = spheres.map((_, i) => imagesOf(spheres, radius, i));
  // What has to be at each centre for each sphere to end with the charge that was put on it.
  const n = spheres.length;
  const rows = spheres.map((s, on) => [
    ...trees.map((tree) => tree.reduce((sum, c) => (c.of === on ? sum + c.q : sum), 0)),
    s.q,
  ]);
  eliminate(rows);
  const inside: PointCharge[][] = spheres.map(() => []);
  for (const [i, tree] of trees.entries()) {
    const size = rows[i]![n]! / rows[i]![i]!;
    if (size !== 0) for (const { x, y, q, of } of tree) inside[of]!.push({ x, y, q: q * size });
  }
  return { radius, spheres, inside, all: inside.flat() };
}

/** Solves linear equations in place, each row with its right-hand side last (Gauss–Jordan). */
function eliminate(rows: number[][]): void {
  const n = rows.length;
  for (let k = 0; k < n; k += 1) {
    let p = k;
    for (let r = k + 1; r < n; r += 1) if (Math.abs(rows[r]![k]!) > Math.abs(rows[p]![k]!)) p = r;
    [rows[k], rows[p]] = [rows[p]!, rows[k]!];
    for (let r = 0; r < n; r += 1) {
      if (r === k) continue;
      const f = rows[r]![k]! / rows[k]![k]!;
      if (f !== 0) for (let j = k; j <= n; j += 1) rows[r]![j]! -= f * rows[k]![j]!;
    }
  }
}

/** The force on a sphere from all the others, N: what they do to the charge on it, wherever it is. */
export function forceOn(
  c: Conductors,
  which: number,
): { readonly fx: number; readonly fy: number } {
  const others = c.inside.flatMap((list, i) => (i === which ? [] : list));
  let [fx, fy] = [0, 0];
  for (const own of c.inside[which]!) {
    const f = pointField(others, own.x, own.y);
    fx += own.q * f.ex;
    fy += own.q * f.ey;
  }
  return { fx, fy };
}

/** Coulomb's law for two points, N: positive when they push each other apart. */
export const coulombForce = (q1: number, q2: number, apart: number) =>
  (COULOMB * q1 * q2) / apart ** 2;

/** Charge on each square metre of a sphere, C/m², at an angle round it: ε₀ times the field there. */
export function surfaceCharge(c: Conductors, which: number, angle: number): number {
  const s = c.spheres[which]!;
  const [nx, ny] = [Math.cos(angle), Math.sin(angle)];
  // A hair outside the metal, where the field is straight out of it.
  const r = c.radius * (1 + 1e-9);
  const f = pointField(c.all, s.x + r * nx, s.y + r * ny);
  return EPSILON_0 * (f.ex * nx + f.ey * ny);
}

// ---------- plates ----------
export interface Plates {
  /** Across the field: how long each plate is, seen end on, m. */
  readonly width: number;
  readonly gap: number;
  readonly volts: number;
  /** Strips of the plate at x = −gap/2, from y0 to y1, and the charge on each square metre. */
  readonly strips: readonly { readonly y0: number; readonly y1: number; readonly sigma: number }[];
}

/** Strips on half a plate; the other half is the same. A drawing needs fewer than a reading. */
const STRIPS = 24;

/** ∫ ln √(dx² + t²) dt from t0 to t1. */
function logs(dx: number, t0: number, t1: number): number {
  const at = (t: number) => {
    const r2 = dx * dx + t * t;
    return r2 === 0 ? 0 : 0.5 * t * Math.log(r2) - t + (dx === 0 ? 0 : dx * Math.atan(t / dx));
  };
  return at(t1) - at(t0);
}

export function chargedPlates(width: number, gap: number, volts: number, count = STRIPS): Plates {
  // Cuts closer together toward the edge, where the charge crowds.
  const cut = (i: number) => (width / 2) * Math.sin((Math.PI / 2) * (i / count));
  const strips = Array.from({ length: count }, (_, i) => ({ y0: cut(i), y1: cut(i + 1) }));
  const c = -1 / (2 * Math.PI * EPSILON_0);
  // Each strip stands for four: itself, its mirror on the same plate, and both on the other with −σ.
  const effect = (y: number, s: { y0: number; y1: number }, dx: number) =>
    logs(dx, y - s.y1, y - s.y0) + logs(dx, y + s.y0, y + s.y1);
  const rows = strips.map((s) => {
    const y = (s.y0 + s.y1) / 2;
    return [...strips.map((o) => c * (effect(y, o, 0) - effect(y, o, gap))), volts / 2];
  });
  eliminate(rows);
  const half = strips.map((s, i) => ({ ...s, sigma: rows[i]![count]! / rows[i]![i]! }));
  return {
    width,
    gap,
    volts,
    strips: [...half.map((s) => ({ y0: -s.y1, y1: -s.y0, sigma: s.sigma })).reverse(), ...half],
  };
}

/** The field of the two plates; volts are from the middle, so +V/2 on one and −V/2 on the other. */
export function plateField(p: Plates, x: number, y: number): FieldAt {
  let [ex, ey, v] = [0, 0, 0];
  for (const sign of [1, -1]) {
    const dx = x + (sign * p.gap) / 2;
    for (const s of p.strips) {
      const [t0, t1] = [y - s.y1, y - s.y0];
      v -= sign * s.sigma * logs(dx, t0, t1);
      // On the plate's own line the field across it is that of its two faces, which cancel.
      if (dx !== 0) ex += sign * s.sigma * (Math.atan(t1 / dx) - Math.atan(t0 / dx));
      ey += sign * s.sigma * 0.5 * Math.log((dx * dx + t1 * t1) / (dx * dx + t0 * t0));
    }
  }
  const c = 1 / (2 * Math.PI * EPSILON_0);
  return { ex: ex * c, ey: ey * c, v: v * c };
}
