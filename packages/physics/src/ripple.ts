/**
 * Small waves on water in a ripple tank, kept going at one frequency. SI units.
 *
 * Every wave here goes on for ever, so the height of the water at each place is
 *
 *   η(x, y, t) = Re( φ(x, y) e^(−iωt) ) = Re φ cos ωt + Im φ sin ωt
 *
 * and the hard part, φ, is worked out once for a set-up (`tankWaves`). What fixes the length of the
 * waves is the water: gravity and the water's skin both pull a crest down, and the floor slows it,
 *
 *   ω² = (g k + σ k³ / ρ) tanh(k h)
 *
 * For waves much longer than the water is deep, and too long for the skin to matter, that is the
 * school formula v = √(g h). In a ripple tank they seldom are.
 *
 * Inside the tank φ obeys Helmholtz's equation ∇²φ + k²φ = 0, and is found here without any grid:
 *
 * - a dipper sends out the ring wave H₀(kr); the bar, a straight wave;
 * - a thin hard barrier with gaps (∂φ/∂n = 0 on it): the flow through each gap is the unknown of an
 *   integral equation, solved at Chebyshev points with its logarithm taken exactly;
 * - a hard wall, straight or an arc: the step in φ across it is the unknown, by Maue's formula, the
 *   same way;
 * - a shallow part with a straight edge: the waves along the edge must match on both sides, which is
 *   Snell's law, and the energy that arrives must leave.
 *
 * They fade as they go, by the friction in the water and in the thin layer that rubs on the floor
 * (Lamb, Hydrodynamics, §§ 348 and 329). The tank's sides soak waves up, as its foam beaches do.
 * Cross-checked against validation/pa_validation/ripple.py: the water column integrated from the floor
 * up, one gap and one flat wall by Mathieu functions, and arcs and pairs of gaps by plain panels.
 */
import { STANDARD_GRAVITY } from "./sonometer";

/** Clean water at 20 °C: kg/m³, N/m and m²/s. */
export const RIPPLE_WATER = { density: 998.2, tension: 0.0728, viscosity: 1.004e-6 } as const;
const SKIN = RIPPLE_WATER.tension / RIPPLE_WATER.density;

export interface WaterWave {
  /** Hz, and the water's depth, m. */
  readonly frequency: number;
  readonly depth: number;
  /** Radians to a metre, and crest to crest, m. */
  readonly k: number;
  readonly length: number;
  /** How fast a crest goes, and how fast the waves' energy goes, m/s. */
  readonly speed: number;
  readonly group: number;
  /** The height falls by this share of itself in each metre, 1/m. */
  readonly fade: number;
}

const squared = (k: number, depth: number, skin = SKIN) =>
  (STANDARD_GRAVITY * k + skin * k ** 3) * Math.tanh(k * depth);

/** The waves of one frequency on water of one depth. */
export function waterWave(frequency: number, depth: number): WaterWave {
  const k = numberFor(frequency, depth);
  const omega = 2 * Math.PI * frequency;
  const th = Math.tanh(k * depth);
  const group =
    ((STANDARD_GRAVITY + 3 * SKIN * k * k) * th +
      (STANDARD_GRAVITY * k + SKIN * k ** 3) * depth * (1 - th * th)) /
    (2 * omega);
  const nu = RIPPLE_WATER.viscosity;
  const slowing = 2 * nu * k * k + (k * Math.sqrt((nu * omega) / 2)) / Math.sinh(2 * k * depth);
  return {
    frequency,
    depth,
    k,
    length: (2 * Math.PI) / k,
    speed: omega / k,
    group,
    fade: slowing / group,
  };
}

/** The k whose waves have this frequency. It grows with frequency, so there is only one. */
function numberFor(frequency: number, depth: number, skin = SKIN): number {
  if (!(frequency > 0) || !(depth > 0))
    throw new RangeError(`no waves at ${frequency} Hz on ${depth} m of water`);
  const goal = (2 * Math.PI * frequency) ** 2;
  let [low, high] = [0, 1];
  while (squared(high, depth, skin) < goal) [low, high] = [high, 2 * high];
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (squared(mid, depth, skin) < goal) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The school formula, for waves long beside the depth: √(g h), m/s. */
export const longWaveSpeed = (depth: number) => Math.sqrt(STANDARD_GRAVITY * depth);
/** The speed if the water had no skin, m/s: what its depth alone does to waves of this frequency. */
export const speedWithoutSkin = (frequency: number, depth: number) =>
  (2 * Math.PI * frequency) / numberFor(frequency, depth, 0);

// ---------- Bessel functions ----------

/** J₀, Y₀, J₁ and Y₁ of x > 0: the power series near nothing, and Hankel's own further out. */
export function bessel(x: number): readonly [number, number, number, number] {
  if (x < 12) {
    // Σ (−x²/4)^m / (m!)², and with it the harmonic numbers Y needs.
    const q = (-x * x) / 4;
    let [term, harmonic, j0, y0, j1, y1] = [1, 0, 1, 0, 1, 1];
    for (let m = 1; m < 60; m++) {
      term *= q / (m * m);
      harmonic += 1 / m;
      j0 += term;
      y0 -= term * harmonic;
      const next = term / (m + 1);
      j1 += next;
      y1 += next * (2 * harmonic + 1 / (m + 1));
      if (Math.abs(term) * harmonic < 1e-17 * Math.abs(j0)) break;
    }
    const log = Math.log(x / 2) + 0.5772156649015329;
    j1 *= x / 2;
    return [
      j0,
      (2 / Math.PI) * (log * j0 + y0),
      j1,
      (2 / Math.PI) * (log * j1 - 1 / x) - (x / (2 * Math.PI)) * y1,
    ];
  }
  const far = (order: 0 | 1): readonly [number, number] => {
    const mu = 4 * order * order;
    let [p, q, term] = [1, 0, 1];
    for (let m = 1; m < 24; m++) {
      const next = (term * (mu - (2 * m - 1) ** 2)) / (m * 8 * x);
      if (Math.abs(next) > Math.abs(term)) break;
      term = next;
      const sign = m % 4 < 2 ? 1 : -1;
      if (m % 2) q += sign * term;
      else p += (m % 4 === 2 ? -1 : 1) * term;
      if (Math.abs(term) < 1e-17) break;
    }
    const at = x - (order / 2 + 0.25) * Math.PI;
    const size = Math.sqrt(2 / (Math.PI * x));
    const [c, s] = [Math.cos(at), Math.sin(at)];
    return [size * (p * c - q * s), size * (p * s + q * c)];
  };
  return [...far(0), ...far(1)] as unknown as readonly [number, number, number, number];
}

// ---------- the tank ----------

/** m, in the tank: x the way the bar's waves go, and y to their left. */
export type WaterPlace = readonly [x: number, y: number];

export type WaveMaker =
  /** The bar, right across the tank at x. Its waves are 1 high there. */
  | { readonly kind: "bar"; readonly x: number }
  /** Dippers that move together, each with waves 1 high `DIPPER_AT` from it. */
  | { readonly kind: "dippers"; readonly at: readonly WaterPlace[] };
/** How far from a dipper its waves are taken to be 1 high, m. */
export const DIPPER_AT = 0.01;

export type Obstacle =
  /** A thin hard barrier right across the tank at x, open from each `from` to its `to`. */
  | {
      readonly kind: "barrier";
      readonly x: number;
      readonly gaps: readonly { readonly from: number; readonly to: number }[];
    }
  /**
   * A thin hard wall: its middle, half its length along itself, the way its face looks (radians from
   * the way the bar's waves go), and how much it is bent: 1/radius, + for hollow toward `faces`.
   */
  | {
      readonly kind: "wall";
      readonly middle: WaterPlace;
      readonly half: number;
      readonly faces: number;
      readonly bend: number;
    }
  /**
   * From a straight edge on, the water is only this deep. The edge goes through `through`, and its
   * normal is turned `angle` from the way the bar's waves go. Its waves are the bar's.
   */
  | {
      readonly kind: "shallow";
      readonly depth: number;
      readonly through: WaterPlace;
      readonly angle: number;
    };

export interface Tank {
  readonly frequency: number;
  readonly depth: number;
  readonly from: WaveMaker;
  readonly thing?: Obstacle;
  /** Water that rubs on nothing, so its waves never fade: to compare with the exact answers. */
  readonly fadeless?: boolean;
}

/** φ at a place, into `out` as its real and imaginary parts. */
export type WaveAt = (x: number, y: number, out: Float64Array) => void;

/** Places in rows, `apart` from each other, from the first at x0, y0, m. */
export interface Rows {
  readonly x0: number;
  readonly y0: number;
  readonly apart: number;
  readonly across: number;
  readonly rows: number;
}
/** φ at every one of them, row by row. */
export interface Picture {
  readonly re: Float32Array;
  readonly im: Float32Array;
}
interface Waves {
  readonly at: WaveAt;
  /** The same for a whole picture, many times faster than one place after another. */
  readonly fill: (rows: Rows) => Picture;
}

/** Rings nearer than this to a dipper are not followed: it is there itself, m. */
const CLOSEST = 0.002;

/**
 * What a ring wave does at a distance: H₀ and H₁ of kr with the fading in. Looked up in a table for a
 * whole picture (out by less than 1 part in 5000), or worked out each time.
 */
function rings(wave: WaterWave, exact: boolean, reach: number) {
  const { k, fade, length } = wave;
  if (exact)
    return {
      step: 0,
      table: new Float64Array(0),
      of: (r: number, out: Float64Array) => {
        const [j0, y0, j1, y1] = bessel(k * r);
        const e = Math.exp(-fade * r);
        [out[0], out[1], out[2], out[3]] = [j0 * e, y0 * e, j1 * e, y1 * e];
      },
    };
  const step = length / 200;
  const table = new Float64Array(4 * (Math.ceil(reach / step) + 2));
  for (let i = 0; i < table.length / 4; i++) {
    const r = Math.max(i, 0.5) * step;
    const e = Math.exp(-fade * r);
    table.set(
      bessel(k * r).map((v) => v * e),
      4 * i,
    );
  }
  const last = table.length / 4 - 2;
  const of = (r: number, out: Float64Array) => {
    const at = r / step;
    const i = Math.min(last, at | 0);
    const f = at - i;
    const n = 4 * i;
    out[0] = table[n]! + f * (table[n + 4]! - table[n]!);
    out[1] = table[n + 1]! + f * (table[n + 5]! - table[n + 1]!);
    out[2] = table[n + 2]! + f * (table[n + 6]! - table[n + 2]!);
    out[3] = table[n + 3]! + f * (table[n + 7]! - table[n + 3]!);
  };
  return { of, step, table };
}
type Rings = ReturnType<typeof rings>;

/** Points that send rings out: x, y, the way each faces, and the real and imaginary parts of its size. */
const POINT = 6;
/**
 * Adds what these points send out to every place whose `where` is `only`: H₀ from an opening, or H₁
 * times the cosine from the way it faces, from a wall. One point after another, straight from the
 * table: this is where the time goes.
 */
function addRings(
  { x0, y0, apart, across, rows }: Rows,
  { re, im }: Picture,
  points: Float64Array,
  { step, table }: Rings,
  order: 0 | 1,
  where?: Uint8Array,
  only = 0,
) {
  const n = table.length / 4;
  const pairs = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    pairs[2 * i] = table[4 * i + 2 * order]!;
    pairs[2 * i + 1] = table[4 * i + 2 * order + 1]!;
  }
  for (let p = 0; p < points.length; p += POINT) {
    const [px, py, fx, fy] = [points[p]!, points[p + 1]!, points[p + 2]!, points[p + 3]!];
    const [pr, pi] = [points[p + 4]!, points[p + 5]!];
    let i = 0;
    for (let row = 0; row < rows; row++) {
      const dy = y0 + row * apart - py;
      for (let col = 0; col < across; col++, i++) {
        if (where !== undefined && where[i] !== only) continue;
        const dx = x0 + col * apart - px;
        const r = Math.max(1e-6, Math.sqrt(dx * dx + dy * dy));
        const at = r / step;
        const whole = at | 0;
        const f = at - whole;
        const t = 2 * whole;
        let hr = pairs[t]! + f * (pairs[t + 2]! - pairs[t]!);
        let hi = pairs[t + 1]! + f * (pairs[t + 3]! - pairs[t + 1]!);
        if (order === 1) {
          const facing = (dx * fx + dy * fy) / r;
          hr *= facing;
          hi *= facing;
        }
        re[i]! += hr * pr - hi * pi;
        im[i]! += hr * pi + hi * pr;
      }
    }
  }
}
/** A picture from a place at a time. */
function filled({ x0, y0, apart, across, rows }: Rows, at: WaveAt): Picture {
  const picture = { re: new Float32Array(across * rows), im: new Float32Array(across * rows) };
  const out = new Float64Array(2);
  for (let row = 0, i = 0; row < rows; row++)
    for (let col = 0; col < across; col++, i++) {
      at(x0 + col * apart, y0 + row * apart, out);
      picture.re[i] = out[0]!;
      picture.im[i] = out[1]!;
    }
  return picture;
}

/** Points along an opening or a wall, close together toward its ends, where the flow is fiercest. */
const nodesFor = (k: number, half: number) => Math.ceil(1.15 * k * half) + 14;
const nodes = (n: number) => Array.from({ length: n }, (_, j) => ((j + 0.5) * Math.PI) / n);

/**
 * Weights for ∫₀^π ln|cos t − cos t′| f(t′) dt′ at the nodes, exact for every cosine they can tell
 * apart: ln|cos t − cos t′| = −ln 2 − Σ (2/m) cos mt cos mt′.
 */
function logWeights(ts: readonly number[]): Float64Array {
  const n = ts.length;
  const cos = new Float64Array(n * n);
  for (let m = 0; m < n; m++) for (let i = 0; i < n; i++) cos[m * n + i] = Math.cos(m * ts[i]!);
  const out = new Float64Array(n * n);
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) {
      let sum = -Math.LN2;
      for (let m = 1; m < n; m++) sum -= (2 / m) * cos[m * n + i]! * cos[m * n + j]!;
      out[i * n + j] = out[j * n + i] = (sum * Math.PI) / n;
    }
  return out;
}

/** Solves A x = b for complex numbers, by elimination; A is n × n, [re, im] by rows. */
function solve(a: Float64Array, b: Float64Array, n: number): Float64Array {
  for (let c = 0; c < n; c++) {
    let best = c;
    let most = 0;
    for (let r = c; r < n; r++) {
      const size = Math.hypot(a[2 * (r * n + c)]!, a[2 * (r * n + c) + 1]!);
      if (size > most) [most, best] = [size, r];
    }
    if (best !== c) {
      for (let j = 0; j < 2 * n; j++) {
        const [p, q] = [2 * c * n + j, 2 * best * n + j];
        [a[p], a[q]] = [a[q]!, a[p]!];
      }
      for (const j of [0, 1]) [b[2 * c + j], b[2 * best + j]] = [b[2 * best + j]!, b[2 * c + j]!];
    }
    const at = 2 * (c * n + c);
    const [pr, pi] = [a[at]!, a[at + 1]!];
    const size = pr * pr + pi * pi;
    for (let r = c + 1; r < n; r++) {
      const [vr, vi] = [a[2 * (r * n + c)]!, a[2 * (r * n + c) + 1]!];
      const [fr, fi] = [(vr * pr + vi * pi) / size, (vi * pr - vr * pi) / size];
      if (!fr && !fi) continue;
      for (let j = c + 1; j < n; j++) {
        const [p, q] = [2 * (r * n + j), 2 * (c * n + j)];
        const [xr, xi] = [a[q]!, a[q + 1]!];
        a[p]! -= fr * xr - fi * xi;
        a[p + 1]! -= fr * xi + fi * xr;
      }
      const [xr, xi] = [b[2 * c]!, b[2 * c + 1]!];
      b[2 * r]! -= fr * xr - fi * xi;
      b[2 * r + 1]! -= fr * xi + fi * xr;
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    let [sr, si] = [b[2 * r]!, b[2 * r + 1]!];
    for (let j = r + 1; j < n; j++) {
      const p = 2 * (r * n + j);
      sr -= a[p]! * b[2 * j]! - a[p + 1]! * b[2 * j + 1]!;
      si -= a[p]! * b[2 * j + 1]! + a[p + 1]! * b[2 * j]!;
    }
    const at = 2 * (r * n + r);
    const [pr, pi] = [a[at]!, a[at + 1]!];
    const size = pr * pr + pi * pi;
    b[2 * r] = (sr * pr + si * pi) / size;
    b[2 * r + 1] = (si * pr - sr * pi) / size;
  }
  return b;
}

/**
 * H₀(k r) between two nodes of one curve, split for `logWeights`: Y₀ = (2/π) ln|cos t − cos t′| J₀ and
 * a smooth part. `half` is the curve's half-length and `apart` the straight distance.
 */
function split(k: number, half: number, apart: number, along: number) {
  if (along === 0)
    return { j0: 1, smooth: (2 / Math.PI) * (Math.log((k * half) / 2) + 0.5772156649015329) };
  const [j0, y0] = bessel(k * apart);
  return { j0, smooth: y0 - (2 / Math.PI) * Math.log(along) * j0 };
}

/** The waves of the bar or the dippers with nothing in their way, and which way they slope there. */
function maker(from: WaveMaker, wave: WaterWave, ring: Rings) {
  const { k, fade } = wave;
  const h = new Float64Array(4);
  const size = Math.sqrt((Math.PI * k * DIPPER_AT) / 2);
  const at: WaveAt =
    from.kind === "bar"
      ? (x, _, out) => {
          const d = Math.abs(x - from.x);
          const e = Math.exp(-fade * d);
          out[0] = e * Math.cos(k * d);
          out[1] = e * Math.sin(k * d);
        }
      : (x, y, out) => {
          out[0] = out[1] = 0;
          for (const [a, b] of from.at) {
            ring.of(Math.max(CLOSEST, Math.sqrt((x - a) ** 2 + (y - b) ** 2)), h);
            out[0]! += size * h[0]!;
            out[1]! += size * h[1]!;
          }
        };
  /** ∇φ · n. */
  const slope = (x: number, y: number, nx: number, ny: number, out: Float64Array) => {
    if (from.kind === "bar") {
      at(x, y, out);
      const by = k * nx * Math.sign(x - from.x);
      [out[0], out[1]] = [-by * out[1]!, by * out[0]!];
      return;
    }
    out[0] = out[1] = 0;
    for (const [a, b] of from.at) {
      const r = Math.max(CLOSEST, Math.hypot(x - a, y - b));
      ring.of(r, h);
      const by = (-size * k * ((x - a) * nx + (y - b) * ny)) / r;
      out[0]! += by * h[2]!;
      out[1]! += by * h[3]!;
    }
  };
  return { at, slope };
}

type Barrier = Extract<Obstacle, { kind: "barrier" }>;
/**
 * A hard barrier with gaps. Beyond it, φ = −(i/2) Σ ∫ H₀(kr) v dy, where v is the flow through each
 * gap; before it, the waves that come, their mirror image, and the same with its sign turned. The two
 * must meet in the gaps, which says that −(i/2) ∫ H₀ v dy is there the wave that comes.
 */
function throughGaps(
  b: Barrier,
  wave: WaterWave,
  ring: Rings,
  comes: ReturnType<typeof maker>,
): Waves {
  const { k } = wave;
  const points: { y: number; gap: number; i: number }[] = [];
  const own = b.gaps.map(({ from, to }, gap) => {
    const half = (to - from) / 2;
    const ts = nodes(nodesFor(k, half));
    const start = points.length;
    ts.forEach((t, i) => points.push({ y: (from + to) / 2 + half * Math.cos(t), gap, i }));
    return { half, ts, start, logs: logWeights(ts) };
  });
  const n = points.length;
  const a = new Float64Array(2 * n * n);
  const rhs = new Float64Array(2 * n);
  const now = new Float64Array(2);
  points.forEach((p, i) => {
    points.forEach((q, j) => {
      const g = own[q.gap]!;
      const share = Math.PI / g.ts.length;
      const apart = Math.abs(p.y - q.y);
      const at = 2 * (i * n + j);
      if (p.gap === q.gap) {
        const { j0, smooth } = split(k, g.half, apart, apart / g.half);
        const log = g.logs[p.i * g.ts.length + q.i]!;
        a[at] = 0.5 * ((2 / Math.PI) * log * j0 + share * smooth);
        a[at + 1] = -0.5 * share * j0;
      } else {
        const [j0, y0] = bessel(k * apart);
        a[at] = 0.5 * share * y0;
        a[at + 1] = -0.5 * share * j0;
      }
    });
    comes.at(b.x, p.y, now);
    rhs.set(now, 2 * i);
  });
  const flow = solve(a, rhs, n);
  const sends = Float64Array.from(
    points.flatMap((p, j) => {
      const share = Math.PI / own[p.gap]!.ts.length;
      // With −i/2 in: (r + i m)(−i/2) = (m − i r)/2.
      return [b.x, p.y, 1, 0, (share * flow[2 * j + 1]!) / 2, (-share * flow[2 * j]!) / 2];
    }),
  );
  const h = new Float64Array(4);
  const beyond = (dx: number, y: number, out: Float64Array) => {
    let [re, im] = [0, 0];
    for (let j = 0; j < sends.length; j += POINT) {
      const dy = y - sends[j + 1]!;
      ring.of(Math.max(1e-6, Math.sqrt(dx * dx + dy * dy)), h);
      const [fr, fi] = [sends[j + 4]!, sends[j + 5]!];
      re += h[0]! * fr - h[1]! * fi;
      im += h[0]! * fi + h[1]! * fr;
    }
    [out[0], out[1]] = [re, im];
  };
  const back = new Float64Array(2);
  const before: WaveAt = (x, y, out) => {
    comes.at(x, y, out);
    comes.at(2 * b.x - x, y, back);
    out[0]! += back[0]!;
    out[1]! += back[1]!;
  };
  return {
    at: (x, y, out) => {
      const dx = x - b.x;
      beyond(Math.abs(dx), y, out);
      if (dx >= 0) return;
      const [re, im] = [out[0]!, out[1]!];
      before(x, y, out);
      out[0]! -= re;
      out[1]! -= im;
    },
    fill: (rows) => {
      const size = rows.across * rows.rows;
      const picture = { re: new Float32Array(size), im: new Float32Array(size) };
      addRings(rows, picture, sends, ring, 0);
      const out = new Float64Array(2);
      for (let row = 0, i = 0; row < rows.rows; row++)
        for (let col = 0; col < rows.across; col++, i++) {
          const x = rows.x0 + col * rows.apart;
          if (x >= b.x) continue;
          before(x, rows.y0 + row * rows.apart, out);
          picture.re[i] = out[0]! - picture.re[i]!;
          picture.im[i] = out[1]! - picture.im[i]!;
        }
      return picture;
    },
  };
}

type Wall = Extract<Obstacle, { kind: "wall" }>;
/** Along a wall by p from −1 to 1: the place, and the way its face looks. */
export function wallAt(
  w: Wall,
  p: number,
): { readonly at: WaterPlace; readonly faces: WaterPlace } {
  const s = p * w.half;
  const turn = w.faces + s * w.bend;
  // Along the wall is a quarter turn from its face; an arc's chord is a sine.
  const chord = w.bend === 0 ? s : Math.sin((s * w.bend) / 2) / (w.bend / 2);
  const way = w.faces + (s * w.bend) / 2;
  return {
    at: [w.middle[0] + chord * Math.sin(way), w.middle[1] - chord * Math.cos(way)],
    faces: [Math.cos(turn), Math.sin(turn)],
  };
}

/**
 * A hard wall. φ is the wave that comes and ∫ μ ∂G/∂n ds, where μ is the step in φ from the wall's
 * back to its face, nothing at its ends: μ = Σ bₘ sin mt, with s = half × cos t. No flow through the
 * wall gives, by Maue's formula and times half × sin t,
 *
 *   d/dt ∫ G μ′ dt′ + (k half)² sin t ∫ G (n·n′) μ sin t′ dt′ = −half sin t ∂φ/∂n
 */
function offWall(w: Wall, wave: WaterWave, ring: Rings, comes: ReturnType<typeof maker>): Waves {
  const { k } = wave;
  const { half } = w;
  const n = nodesFor(k, half);
  const ts = nodes(n);
  const logs = logWeights(ts);
  const on = ts.map((t) => wallAt(w, Math.cos(t)));
  const share = Math.PI / n;
  const terms = n - 1;
  const [sin, cos] = [new Float64Array(terms * n), new Float64Array(terms * n)];
  for (let m = 1; m < n; m++)
    for (let i = 0; i < n; i++) {
      sin[(m - 1) * n + i] = Math.sin(m * ts[i]!);
      cos[(m - 1) * n + i] = Math.cos(m * ts[i]!);
    }
  // First over t′, for each term of μ; then onto each sine in t.
  const [one, two] = [new Float64Array(2 * n * terms), new Float64Array(2 * n * terms)];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const [p, q] = [on[i]!, on[j]!];
      const apart = Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]);
      const { j0, smooth } = split(k, half, apart, Math.abs(Math.cos(ts[i]!) - Math.cos(ts[j]!)));
      // G = (i/4) H₀.
      const re = -0.25 * ((2 / Math.PI) * logs[i * n + j]! * j0 + share * smooth);
      const im = 0.25 * share * j0;
      const facing =
        (k * half) ** 2 *
        Math.sin(ts[i]!) *
        Math.sin(ts[j]!) *
        (p.faces[0] * q.faces[0] + p.faces[1] * q.faces[1]);
      for (let m = 0; m < terms; m++) {
        const at = 2 * (i * terms + m);
        const c = (m + 1) * cos[m * n + j]!;
        const s = facing * sin[m * n + j]!;
        one[at]! += re * c;
        one[at + 1]! += im * c;
        two[at]! += re * s;
        two[at + 1]! += im * s;
      }
    }
  const a = new Float64Array(2 * terms * terms);
  const rhs = new Float64Array(2 * terms);
  const now = new Float64Array(2);
  for (let i = 0; i < n; i++) {
    const p = on[i]!;
    comes.slope(p.at[0], p.at[1], p.faces[0], p.faces[1], now);
    const by = -half * Math.sin(ts[i]!);
    for (let row = 0; row < terms; row++) {
      const [s, c] = [sin[row * n + i]!, -(row + 1) * cos[row * n + i]!];
      for (let m = 0; m < 2 * terms; m++)
        a[2 * row * terms + m]! += c * one[2 * i * terms + m]! + s * two[2 * i * terms + m]!;
      rhs[2 * row]! += by * s * now[0]!;
      rhs[2 * row + 1]! += by * s * now[1]!;
    }
  }
  const step = solve(a, rhs, terms);

  /** The wall as so many points that send waves out; more of them for places close to it. */
  const points = (count: number) => {
    const each = nodes(count).map((t) => {
      const { at, faces } = wallAt(w, Math.cos(t));
      let [re, im] = [0, 0];
      for (let m = 0; m < terms; m++) {
        const s = Math.sin((m + 1) * t);
        re += step[2 * m]! * s;
        im += step[2 * m + 1]! * s;
      }
      // ∂G/∂n = (i/4) k H₁ cos: with i in, (r + i m) i = −m + i r.
      const by = (k / 4) * half * Math.sin(t) * (Math.PI / count);
      return [at[0], at[1], faces[0], faces[1], -im * by, re * by] as const;
    });
    return Float64Array.from(each.flat());
  };
  const far = points(n);
  const near = points(Math.max(n, Math.ceil((Math.PI * half) / 0.002)));
  // Two and a half of the widest steps between the points: beyond that the few are as good.
  const closeBy = (2.5 * Math.PI * half) / n;
  const h = new Float64Array(4);
  // How far a place is from the wall: from the nearest of a few along it is near enough.
  const isNear = (x: number, y: number) => {
    let least = Infinity;
    for (let j = 0; j < far.length; j += 2 * POINT)
      least = Math.min(least, (x - far[j]!) ** 2 + (y - far[j + 1]!) ** 2);
    return least < closeBy ** 2;
  };
  const at: WaveAt = (x, y, out) => {
    const from = isNear(x, y) ? near : far;
    let [re, im] = [0, 0];
    for (let j = 0; j < from.length; j += POINT) {
      const [dx, dy] = [x - from[j]!, y - from[j + 1]!];
      const r = Math.max(1e-6, Math.sqrt(dx * dx + dy * dy));
      ring.of(r, h);
      const facing = (dx * from[j + 2]! + dy * from[j + 3]!) / r;
      const [fr, fi] = [facing * from[j + 4]!, facing * from[j + 5]!];
      re += h[2]! * fr - h[3]! * fi;
      im += h[2]! * fi + h[3]! * fr;
    }
    comes.at(x, y, out);
    out[0]! += re;
    out[1]! += im;
  };
  return {
    at,
    fill: (rows) => {
      const picture = filled(rows, comes.at);
      const where = new Uint8Array(rows.across * rows.rows);
      for (let row = 0, i = 0; row < rows.rows; row++)
        for (let col = 0; col < rows.across; col++, i++)
          where[i] = isNear(rows.x0 + col * rows.apart, rows.y0 + row * rows.apart) ? 1 : 0;
      addRings(rows, picture, far, ring, 1, where, 0);
      addRings(rows, picture, near, ring, 1, where, 1);
      return picture;
    },
  };
}

type Shallow = Extract<Obstacle, { kind: "shallow" }>;
export interface Bending {
  readonly deep: WaterWave;
  readonly shallow: WaterWave;
  /** Between the waves' way and the edge's normal, radians, before it and after it. */
  readonly in: number;
  readonly out: number;
  /** Heights against the wave that comes: what goes on, and what is sent back. */
  readonly on: number;
  readonly back: number;
}
/**
 * Straight waves that meet a straight edge to shallower water. Crests must meet along the edge, so
 * k sin θ is the same on both sides. What each side's waves carry for their height squared is
 * c_g cos θ / (k tanh kh): the heights follow from the crests' meeting and that energy's being kept.
 */
export function bendAtEdge(deep: WaterWave, shallow: WaterWave, angle: number): Bending {
  const sine = (deep.k * Math.sin(angle)) / shallow.k;
  if (!(Math.abs(sine) < 1)) throw new RangeError("the waves would all be sent back");
  const out = Math.asin(sine);
  const carries = (w: WaterWave, a: number) =>
    (w.group * Math.cos(a)) / (w.k * Math.tanh(w.k * w.depth));
  const [one, two] = [carries(deep, angle), carries(shallow, out)];
  return {
    deep,
    shallow,
    in: angle,
    out,
    on: (2 * one) / (one + two),
    back: (one - two) / (one + two),
  };
}

function overEdge(s: Shallow, wave: WaterWave, shallow: WaterWave, barX: number): WaveAt {
  const b = bendAtEdge(wave, shallow, s.angle);
  const [cos, sin] = [Math.cos(s.angle), Math.sin(s.angle)];
  const [x0, y0] = s.through;
  const start = wave.k * (x0 - barX);
  const along = wave.k * sin;
  const goes = b.shallow.k * Math.cos(b.out);
  return (x, y, out) => {
    // Past the edge, and along it.
    const past = (x - x0) * cos + (y - y0) * sin;
    const side = -(x - x0) * sin + (y - y0) * cos;
    if (past < 0) {
      const d = Math.abs(x - barX);
      const e = Math.exp(-wave.fade * d);
      const comes = wave.k * d;
      const back = start - along * side - wave.k * cos * past;
      const eb = b.back * Math.exp(-wave.fade * Math.max(0, back / wave.k));
      out[0] = e * Math.cos(comes) + eb * Math.cos(back);
      out[1] = e * Math.sin(comes) + eb * Math.sin(back);
      return;
    }
    // Where this wave crossed the edge, and how far it had come by then.
    const crossed = side + past * Math.tan(b.out);
    const deep = x0 - barX - crossed * sin;
    const e =
      b.on * Math.exp(-wave.fade * Math.max(0, deep) - (b.shallow.fade * past) / Math.cos(b.out));
    const phase = start - along * side + goes * past;
    out[0] = e * Math.cos(phase);
    out[1] = e * Math.sin(phase);
  };
}

/** The furthest any two places in a school's tank are apart, m. */
const REACH = 0.8;

/** The waves in the tank, ready to be asked for at any place in it; `exact` is slower, for tests. */
export function tankWaves(tank: Tank, exact = false): Waves {
  const { frequency, depth, from, thing } = tank;
  const waveOn = (h: number) => {
    const w = waterWave(frequency, h);
    return tank.fadeless ? { ...w, fade: 0 } : w;
  };
  const wave = waveOn(depth);
  const ring = rings(wave, exact, REACH);
  const comes = maker(from, wave, ring);
  const whole = (at: WaveAt): Waves => ({ at, fill: (rows) => filled(rows, at) });
  if (!thing) return whole(comes.at);
  if (thing.kind === "barrier") return throughGaps(thing, wave, ring, comes);
  if (thing.kind === "wall") return offWall(thing, wave, ring, comes);
  if (from.kind !== "bar") throw new RangeError("the shallow part is worked out for the bar only");
  return whole(overEdge(thing, wave, waveOn(thing.depth), from.x));
}
