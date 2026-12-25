/**
 * Electromagnetic induction: a bar magnet pushed along the axis of a coil, and a coil that turns in an
 * even field.
 *
 * A round bar magnet, magnetised evenly along its length, has the field of a current round its side of
 * Bᵣ/μ₀ for each metre. So its flux through a turn of the coil is Maxwell's mutual inductance of two
 * coaxial rings, added up along the magnet, and how fast that flux changes with distance is only the
 * difference between the magnet's two ends. The e.m.f. is Faraday's, −N dΦ/dt.
 *
 * The current is not simply e.m.f. ÷ R: a changing current makes a changing flux of its own, so
 * L di/dt + Ri = e.m.f. When the magnet is quick, the current is less and later.
 *
 * The coil is taken as thin beside its radius, all its turns at one place. Metres, tesla, webers,
 * volts, henries, seconds. Cross-checked against validation/pa_validation/induction.py.
 */
const MU_0 = 1.25663706127e-6;

/** Complete elliptic integrals K and E for the parameter m = k², by the arithmetic–geometric mean. */
function elliptic(m: number): readonly [K: number, E: number] {
  let [a, g] = [1, Math.sqrt(1 - m)];
  let sum = m / 2;
  let power = 0.5;
  while (Math.abs(a - g) > 1e-15 * a) {
    const c = (a - g) / 2;
    [a, g] = [(a + g) / 2, Math.sqrt(a * g)];
    power *= 2;
    sum += power * c * c;
  }
  const K = Math.PI / (2 * a);
  return [K, K * (1 - sum)];
}

/** Maxwell's mutual inductance of two coaxial rings of radius a and b, a distance z apart, H. */
export function ringMutual(a: number, b: number, z: number): number {
  const m = (4 * a * b) / ((a + b) ** 2 + z * z);
  if (m === 0) return 0;
  const k = Math.sqrt(m);
  const [K, E] = elliptic(m);
  return MU_0 * Math.sqrt(a * b) * ((2 / k - k) * K - (2 / k) * E);
}

export interface BarMagnet {
  readonly radius: number;
  readonly length: number;
  /** Bᵣ, T: positive with the north pole toward +z. */
  readonly remanence: number;
}

/** Gauss–Legendre with 12 points, on 0 to 1 from the middle outward, used in each part of the magnet. */
const POINTS = [
  [0.1252334085114689, 0.2491470458134028],
  [0.3678314989981802, 0.2334925365383548],
  [0.5873179542866175, 0.2031674267230659],
  [0.7699026741943047, 0.1600783285433462],
  [0.9041172563704749, 0.1069393259953184],
  [0.9815606342467192, 0.0471753363865118],
] as const;

/** Flux of the magnet through a ring of radius b, its middle z from the ring's plane, Wb. */
export function barFlux(m: BarMagnet, b: number, z: number): number {
  // Parts no longer than the ring is wide, so that the ring passing close by is not missed.
  const parts = Math.max(2, Math.ceil(m.length / b));
  const half = m.length / 2 / parts;
  let sum = 0;
  for (let p = 0; p < parts; p += 1) {
    const middle = z + (2 * p + 1 - parts) * half;
    for (const [x, w] of POINTS)
      for (const side of [-1, 1]) sum += w * ringMutual(m.radius, b, middle + side * x * half);
  }
  return (m.remanence / MU_0) * half * sum;
}
/** How that flux changes for each metre the magnet is moved toward +z, Wb/m. */
export const barFluxSlope = (m: BarMagnet, b: number, z: number): number =>
  (m.remanence / MU_0) *
  (ringMutual(m.radius, b, z + m.length / 2) - ringMutual(m.radius, b, z - m.length / 2));

/**
 * A round coil's own inductance, H: N turns of mean radius b in a square bundle `side` across, by
 * Weinstein's formula.
 */
export function coilInductance(turns: number, b: number, side: number): number {
  const share = (side / b) ** 2;
  return (
    MU_0 *
    turns ** 2 *
    b *
    ((1 + share / 24) * Math.log((8 * b) / side) + 0.03657 * share - 1.194914)
  );
}

export interface CoilCircuit {
  /** Of the coil and what it is joined to, together, Ω. */
  readonly ohms: number;
  readonly henries: number;
}
/**
 * The current a changing e.m.f. drives round a coil, A, at `steps` + 1 even moments from 0 to `span`,
 * from rest. The e.m.f. is taken as straight between moments, for which each step is exact.
 */
export function coilCurrent(
  c: CoilCircuit,
  emf: (t: number) => number,
  span: number,
  steps: number,
): Float64Array {
  const out = new Float64Array(steps + 1);
  const dt = span / steps;
  const x = (c.ohms * dt) / c.henries;
  const kept = Math.exp(-x);
  // Shares of the e.m.f. at the start and the end of a step that reach its end.
  const first = (1 - kept) / x - kept;
  const last = 1 - (1 - kept) / x;
  let before = emf(0);
  for (let i = 1; i <= steps; i += 1) {
    const now = emf(i * dt);
    out[i] = out[i - 1]! * kept + (first * before + last * now) / c.ohms;
    before = now;
  }
  return out;
}

export interface Generator {
  readonly turns: number;
  /** T, and m² of each turn. */
  readonly field: number;
  readonly area: number;
  /** Turns of the shaft each second. */
  readonly rate: number;
}
/** A coil that turns evenly, facing the field as it starts: its flux through one turn, and its e.m.f. */
export function generatorAt(
  g: Generator,
  t: number,
): { readonly flux: number; readonly emf: number } {
  const w = 2 * Math.PI * g.rate;
  return {
    flux: g.field * g.area * Math.cos(w * t),
    emf: g.turns * g.field * g.area * w * Math.sin(w * t),
  };
}
