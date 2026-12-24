/**
 * The vibrating string on a sonometer.
 *
 * Masses are in kilograms, lengths in metres, times in seconds, frequencies in hertz, tensions in
 * newtons and g in m s⁻². Every function is pure and deterministic. An input outside the
 * physical range gives `undefined` (no result), never NaN or a number that looks valid.
 *
 * A wire of mass per unit length μ is stretched over a fixed bridge and a movable bridge a
 * length l apart, and over a pulley to a hanging load M.
 *
 *   Tension            T  = M g (1 − pulley loss)
 *   Wave speed         v  = √(T / μ)
 *   Harmonic n         fₙ = n v / 2l,   λₙ = 2l / n
 *   Mode shape         yₙ(x, t) = A sin(nπx / l) cos(2π fₙ t)
 *
 * A tuning fork pressed on the box (or a signal) drives the wire at frequency f. Each mode
 * responds as a damped driven oscillator with quality factor Q, so its steady amplitude,
 * relative to the static response, is 1 / |1 − r² + i r / Q| with r = f / fₙ. A paper rider at
 * fraction s along the wire feels mode n in proportion to |sin(nπs)|, and is thrown when that
 * motion passes a threshold: resonance is a narrow band of lengths, not a point.
 *
 * Reviewed and rewritten from Physics Bench's stretched-wire model. Two changes: the response
 * ratio is r = f / fₙ (drive over natural), the standard form, rather than fₙ / f; and the
 * random world (wire, fork tolerances) is left to the simulation, so this file holds no
 * random numbers.
 */

/** Standard gravity, m s⁻², the default for g. */
export const STANDARD_GRAVITY = 9.80665;

/** A wire a school sonometer is strung with. */
export interface SonometerWire {
  readonly id: string;
  /** Sentence-case name, for example "Steel, 30 SWG". */
  readonly name: string;
  /** Standard wire gauge. */
  readonly swg: number;
  /** Diameter, in metres. */
  readonly diameter: number;
  /** Density of the metal, in kg m⁻³. */
  readonly density: number;
}

/** Density of plain carbon steel (piano wire), kg m⁻³. */
export const STEEL_DENSITY = 7850;

/**
 * Steel wires from 28 to 32 SWG. Diameters are the British Standard wire gauge values
 * (BS 3737): 28 SWG = 0.0148 in, 29 = 0.0136 in, 30 = 0.0124 in, 31 = 0.0116 in, 32 = 0.0108 in.
 */
export const SONOMETER_WIRES: readonly SonometerWire[] = [
  {
    id: "steel-28",
    name: "Steel, 28 SWG",
    swg: 28,
    diameter: 0.0148 * 0.0254,
    density: STEEL_DENSITY,
  },
  {
    id: "steel-29",
    name: "Steel, 29 SWG",
    swg: 29,
    diameter: 0.0136 * 0.0254,
    density: STEEL_DENSITY,
  },
  {
    id: "steel-30",
    name: "Steel, 30 SWG",
    swg: 30,
    diameter: 0.0124 * 0.0254,
    density: STEEL_DENSITY,
  },
  {
    id: "steel-31",
    name: "Steel, 31 SWG",
    swg: 31,
    diameter: 0.0116 * 0.0254,
    density: STEEL_DENSITY,
  },
  {
    id: "steel-32",
    name: "Steel, 32 SWG",
    swg: 32,
    diameter: 0.0108 * 0.0254,
    density: STEEL_DENSITY,
  },
];

/** The wire with this id, or undefined. */
export function sonometerWireById(id: string): SonometerWire | undefined {
  return SONOMETER_WIRES.find((w) => w.id === id);
}

/** The frequencies stamped on a school set of tuning forks, Hz. */
export const TUNING_FORKS: readonly number[] = [256, 288, 320, 341.3, 384, 426.7, 480, 512];

const positive = (x: number): boolean => Number.isFinite(x) && x > 0;
const harmonic = (n: number): boolean => Number.isInteger(n) && n >= 1;
/** A result that overflowed or underflowed to nothing is no result. */
const result = (x: number): number | undefined => (positive(x) ? x : undefined);

/** Mass per unit length of a round wire: μ = ρ π d² / 4, in kg m⁻¹. */
export function linearDensity(diameter: number, density: number): number | undefined {
  if (!positive(diameter) || !positive(density)) return undefined;
  return result((density * Math.PI * diameter * diameter) / 4);
}

/** μ of one of the catalogued wires, kg m⁻¹. */
export function wireLinearDensity(wire: SonometerWire): number {
  return (wire.density * Math.PI * wire.diameter * wire.diameter) / 4;
}

/**
 * Tension from the hanging load: T = M g (1 − loss), in newtons. `pulleyLoss` is the fraction of
 * the load lost to friction in the pulley, from 0 up to (not including) 1.
 */
export function tensionFromLoad(
  mass: number,
  g: number = STANDARD_GRAVITY,
  pulleyLoss = 0,
): number | undefined {
  if (!positive(mass) || !positive(g)) return undefined;
  if (!Number.isFinite(pulleyLoss) || pulleyLoss < 0 || pulleyLoss >= 1) return undefined;
  return result(mass * g * (1 - pulleyLoss));
}

/** Speed of a transverse wave on the wire: v = √(T / μ), in m s⁻¹. */
export function waveSpeed(tension: number, mu: number): number | undefined {
  if (!positive(tension) || !positive(mu)) return undefined;
  return result(Math.sqrt(tension / mu));
}

/** Frequency of harmonic n on a vibrating length l: fₙ = n v / 2l, in Hz. */
export function harmonicFrequency(n: number, length: number, speed: number): number | undefined {
  if (!harmonic(n) || !positive(length) || !positive(speed)) return undefined;
  return result((n * speed) / (2 * length));
}

/** Wavelength of harmonic n on a vibrating length l: λₙ = 2l / n, in metres. */
export function harmonicWavelength(n: number, length: number): number | undefined {
  if (!harmonic(n) || !positive(length)) return undefined;
  return result((2 * length) / n);
}

/** The vibrating length at which harmonic n sounds at frequency f: l = n v / 2f, in metres. */
export function resonantLength(frequency: number, speed: number, n = 1): number | undefined {
  if (!positive(frequency) || !positive(speed) || !harmonic(n)) return undefined;
  return result((n * speed) / (2 * frequency));
}

/** Positions of the nodes of harmonic n, from 0 to l inclusive (n + 1 of them), in metres. */
export function nodePositions(n: number, length: number): number[] | undefined {
  if (!harmonic(n) || !positive(length)) return undefined;
  return Array.from({ length: n + 1 }, (_, k) => (k * length) / n);
}

/** Positions of the antinodes of harmonic n (n of them), in metres. */
export function antinodePositions(n: number, length: number): number[] | undefined {
  if (!harmonic(n) || !positive(length)) return undefined;
  return Array.from({ length: n }, (_, k) => ((k + 0.5) * length) / n);
}

/**
 * Displacement of the wire in its standing wave of harmonic n:
 * y(x, t) = A sin(nπx / l) cos(2π fₙ t), with fₙ = n v / 2l. Zero outside the bridges.
 */
export function modeDisplacement(
  n: number,
  x: number,
  t: number,
  length: number,
  speed: number,
  amplitude: number,
): number | undefined {
  const fn = harmonicFrequency(n, length, speed);
  if (fn === undefined || !Number.isFinite(x) || !Number.isFinite(t)) return undefined;
  if (!Number.isFinite(amplitude) || amplitude < 0) return undefined;
  if (x <= 0 || x >= length) return 0;
  return amplitude * Math.sin((n * Math.PI * x) / length) * Math.cos(2 * Math.PI * fn * t);
}

/**
 * Steady amplitude of a damped driven mode, relative to its static response:
 * 1 / √((1 − r²)² + (r / Q)²), with r = f / fₙ. The peak, at r = √(1 − 1/2Q²), is
 * Q / √(1 − 1/4Q²), close to Q for a sharp resonance.
 */
export function drivenResponse(drive: number, natural: number, q: number): number | undefined {
  if (!positive(drive) || !positive(natural) || !positive(q)) return undefined;
  const r = drive / natural;
  return 1 / Math.sqrt((1 - r * r) ** 2 + (r / q) ** 2);
}

/**
 * Phase by which the mode lags the drive, in radians from 0 to π: atan2(r / Q, 1 − r²).
 * A quarter turn (π / 2) exactly at resonance.
 */
export function drivenPhase(drive: number, natural: number, q: number): number | undefined {
  if (!positive(drive) || !positive(natural) || !positive(q)) return undefined;
  const r = drive / natural;
  return Math.atan2(r / q, 1 - r * r);
}

/** A sonometer driven at one frequency. */
export interface DrivenSonometer {
  /** Vibrating length between the bridges, m. */
  readonly length: number;
  /** Wave speed on the wire, m s⁻¹. */
  readonly speed: number;
  /** Driving frequency (the fork or the signal), Hz. */
  readonly frequency: number;
  /** Quality factor of each of the wire's modes. */
  readonly q: number;
  /** How many harmonics take part. Defaults to 4. */
  readonly modes?: number;
}

function validDriven(d: DrivenSonometer): boolean {
  const modes = d.modes ?? 4;
  return (
    positive(d.length) &&
    positive(d.speed) &&
    positive(d.frequency) &&
    positive(d.q) &&
    harmonic(modes) &&
    modes <= 64
  );
}

/**
 * Displacement of the driven wire at x and t, as the sum of its modes in steady state, each
 * shaped sin(nπx / l), scaled by its driven response, lagging by its phase, and driven equally
 * (a fork on the box shakes both bridges). `drive` is the drive strength, in metres of static
 * displacement per mode.
 */
export function drivenDisplacement(
  d: DrivenSonometer,
  x: number,
  t: number,
  drive: number,
): number | undefined {
  if (!validDriven(d) || !Number.isFinite(x) || !Number.isFinite(t)) return undefined;
  if (!Number.isFinite(drive) || drive < 0) return undefined;
  if (x <= 0 || x >= d.length) return 0;
  let y = 0;
  for (let n = 1; n <= (d.modes ?? 4); n++) {
    const fn = (n * d.speed) / (2 * d.length);
    const r = d.frequency / fn;
    const a = 1 / Math.sqrt((1 - r * r) ** 2 + (r / d.q) ** 2);
    const phi = Math.atan2(r / d.q, 1 - r * r);
    y += a * Math.sin((n * Math.PI * x) / d.length) * Math.cos(2 * Math.PI * d.frequency * t - phi);
  }
  return drive * y;
}

/**
 * The driven wire as two waves running in opposite directions, [toward the far bridge (+x),
 * toward the near bridge (−x)], at x and t. Each mode's part, aₙ sin(nπx/l) cos(ωt − φₙ), is the
 * sum (aₙ/2) sin(kₙx − ωt + φₙ) + (aₙ/2) sin(kₙx + ωt − φₙ): two equal waves that reflect at the
 * bridges and add to the standing wave. Their sum is drivenDisplacement. Zero outside the bridges.
 */
export function drivenTravellingWaves(
  d: DrivenSonometer,
  x: number,
  t: number,
  drive: number,
): [number, number] | undefined {
  if (!validDriven(d) || !Number.isFinite(x) || !Number.isFinite(t)) return undefined;
  if (!Number.isFinite(drive) || drive < 0) return undefined;
  if (x <= 0 || x >= d.length) return [0, 0];
  let right = 0;
  let left = 0;
  const wt = 2 * Math.PI * d.frequency * t;
  for (let n = 1; n <= (d.modes ?? 4); n++) {
    const fn = (n * d.speed) / (2 * d.length);
    const r = d.frequency / fn;
    const a = 1 / Math.sqrt((1 - r * r) ** 2 + (r / d.q) ** 2);
    const phi = Math.atan2(r / d.q, 1 - r * r);
    const kx = (n * Math.PI * x) / d.length;
    right += (a / 2) * Math.sin(kx - wt + phi);
    left += (a / 2) * Math.sin(kx + wt - phi);
  }
  return [drive * right, drive * left];
}

/** The driven wire at a row of places, ready to be drawn at any moment. */
export interface DrivenWire {
  /** How far each place swings, m. */
  readonly swing: readonly number[];
  /** Each place's displacement at time t; the same as `drivenDisplacement`. */
  at(t: number): number[];
  /** Each place's two running waves at time t; the same as `drivenTravellingWaves`. */
  waves(t: number): { readonly right: number[]; readonly left: number[] };
}

/**
 * `drivenDisplacement` for many places at once. Every place moves as A cos ωt + B sin ωt, so the modes
 * are added up once, and a drawing that moves needs only one cosine and one sine for each moment.
 */
export function drivenWire(
  d: DrivenSonometer,
  places: readonly number[],
  drive: number,
): DrivenWire | undefined {
  if (!validDriven(d) || !Number.isFinite(drive) || drive < 0) return undefined;
  const w = 2 * Math.PI * d.frequency;
  const modes = Array.from({ length: d.modes ?? 4 }, (_, i) => {
    const n = i + 1;
    const r = d.frequency / ((n * d.speed) / (2 * d.length));
    const a = drive / Math.sqrt((1 - r * r) ** 2 + (r / d.q) ** 2);
    const phi = Math.atan2(r / d.q, 1 - r * r);
    return { k: (n * Math.PI) / d.length, cos: a * Math.cos(phi), sin: a * Math.sin(phi) };
  });
  // Each place: the standing wave's A and B, and the part the two waves have besides half of it.
  const table = places.map((x) => {
    let [a, b, c, e] = [0, 0, 0, 0];
    if (x > 0 && x < d.length)
      for (const m of modes) {
        const [s, q] = [Math.sin(m.k * x), Math.cos(m.k * x)];
        a += s * m.cos;
        b += s * m.sin;
        c += q * m.cos;
        e += q * m.sin;
      }
    return [a, b, c, e] as const;
  });
  return {
    swing: table.map(([a, b]) => Math.hypot(a, b)),
    at(t) {
      const [c, s] = [Math.cos(w * t), Math.sin(w * t)];
      return table.map(([a, b]) => a * c + b * s);
    },
    waves(t) {
      const [c, s] = [Math.cos(w * t), Math.sin(w * t)];
      // sin(kx ∓ (ωt − φ)) taken apart: half the standing wave, and a quarter-turn wave each way.
      const half = table.map(([a, b]) => (a * c + b * s) / 2);
      const turn = table.map(([, , p, q]) => (p * s - q * c) / 2);
      return {
        right: half.map((v, i) => v - turn[i]!),
        left: half.map((v, i) => v + turn[i]!),
      };
    },
  };
}

/** A wire plucked and let go: its length, wave speed and the quality factor of its modes. */
export interface PluckedSonometer {
  /** Vibrating length between the bridges, m. */
  readonly length: number;
  /** Wave speed on the wire, m s⁻¹. */
  readonly speed: number;
  /** Quality factor of each mode. */
  readonly q: number;
  /** How many harmonics are summed. Defaults to 12. */
  readonly modes?: number;
}

/**
 * Displacement of a wire pulled aside to `height` metres at fraction `at` of its length (a
 * triangle) and let go from rest at t = 0. The triangle is a sum of modes, bₙ sin(nπx/l) with
 * bₙ = 2h sin(nπa) / (n²π² a(1 − a)); each then rings as a damped oscillator from rest:
 * e^(−γt) (cos ω′t + (γ/ω′) sin ω′t), with ωₙ = 2πfₙ, γ = ωₙ/2Q and ω′ = ωₙ √(1 − 1/4Q²).
 * Plucked in the middle, only the odd harmonics sound. Zero outside the bridges.
 */
export function pluckedDisplacement(
  p: PluckedSonometer,
  x: number,
  t: number,
  height: number,
  at = 0.5,
): number | undefined {
  const modes = p.modes ?? 12;
  if (!positive(p.length) || !positive(p.speed) || !positive(p.q) || p.q <= 0.5) return undefined;
  if (!harmonic(modes) || modes > 256) return undefined;
  if (!Number.isFinite(x) || !Number.isFinite(t) || t < 0) return undefined;
  if (!Number.isFinite(height) || !Number.isFinite(at) || at <= 0 || at >= 1) return undefined;
  if (x <= 0 || x >= p.length) return 0;
  let y = 0;
  for (let n = 1; n <= modes; n++) {
    const b =
      (2 * height * Math.sin(n * Math.PI * at)) / (n * n * Math.PI * Math.PI * at * (1 - at));
    const w = (n * Math.PI * p.speed) / p.length;
    const gamma = w / (2 * p.q);
    const wd = w * Math.sqrt(1 - 1 / (4 * p.q * p.q));
    const ring = Math.exp(-gamma * t) * (Math.cos(wd * t) + (gamma / wd) * Math.sin(wd * t));
    y += b * Math.sin((n * Math.PI * x) / p.length) * ring;
  }
  return y;
}

/** `pluckedDisplacement` for many places at once: each mode's shape is worked out once. */
export function pluckedWire(
  p: PluckedSonometer,
  places: readonly number[],
  height: number,
  at = 0.5,
): ((t: number) => number[]) | undefined {
  // The same conditions, asked of one place.
  if (pluckedDisplacement(p, p.length / 2, 0, height, at) === undefined) return undefined;
  const modes = Array.from({ length: p.modes ?? 12 }, (_, i) => {
    const n = i + 1;
    const w = (n * Math.PI * p.speed) / p.length;
    return {
      share: (2 * height * Math.sin(n * Math.PI * at)) / (n * n * Math.PI ** 2 * at * (1 - at)),
      gamma: w / (2 * p.q),
      wd: w * Math.sqrt(1 - 1 / (4 * p.q * p.q)),
    };
  });
  const shapes = places.map((x) =>
    x <= 0 || x >= p.length
      ? modes.map(() => 0)
      : modes.map((m, i) => m.share * Math.sin(((i + 1) * Math.PI * x) / p.length)),
  );
  return (t) => {
    const ring = modes.map(
      (m) => Math.exp(-m.gamma * t) * (Math.cos(m.wd * t) + (m.gamma / m.wd) * Math.sin(m.wd * t)),
    );
    return shapes.map((shape) => shape.reduce((sum, v, i) => sum + v * ring[i]!, 0));
  };
}

/**
 * What a pluck at fraction `at` of the wire is made of: how far each harmonic swings beside the
 * first, |sin(nπa)| / (n² sin(πa)) for n = 1 to `count`. The first is always the largest. A harmonic
 * with a node where the wire is plucked is not there at all.
 */
export function pluckMixture(at: number, count = 12): number[] | undefined {
  if (!Number.isFinite(at) || at <= 0 || at >= 1 || !harmonic(count)) return undefined;
  const first = Math.sin(Math.PI * at);
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return Math.abs(Math.sin(n * Math.PI * at)) / (n * n * first);
  });
}

/** The load that gives a wire its lowest note f₁ at length l: M = 4 l² f₁² μ / g(1 − loss), kg. */
export function loadFromNote(
  frequency: number,
  length: number,
  mu: number,
  g: number = STANDARD_GRAVITY,
  pulleyLoss = 0,
): number | undefined {
  if (!positive(frequency) || !positive(length) || !positive(mu) || !positive(g)) return undefined;
  if (!Number.isFinite(pulleyLoss) || pulleyLoss < 0 || pulleyLoss >= 1) return undefined;
  return result(((2 * length * frequency) ** 2 * mu) / (g * (1 - pulleyLoss)));
}

/**
 * Fraction of the peak response at which a paper rider is thrown: a fresh strike on a fork must
 * bring a centred rider within half of its peak motion.
 */
export const RIDER_THRESHOLD = 0.5;

/**
 * How hard the rider at fraction s along the wire is shaken, as a fraction of what throws it
 * (0 at rest, 1 or more and it jumps off). `strength` is the drive's amplitude from 0 to 1
 * (a fresh strike on the rubber pad is 1). The rider feels the strongest mode:
 * max over n of response(f, fₙ, Q) · |sin(nπs)|, divided by RIDER_THRESHOLD · Q.
 */
export function riderExcitation(
  d: DrivenSonometer,
  riderAt: number,
  strength = 1,
): number | undefined {
  if (!validDriven(d)) return undefined;
  if (!Number.isFinite(riderAt) || riderAt < 0 || riderAt > 1) return undefined;
  if (!Number.isFinite(strength) || strength < 0) return undefined;
  let best = 0;
  for (let n = 1; n <= (d.modes ?? 4); n++) {
    const fn = (n * d.speed) / (2 * d.length);
    const r = d.frequency / fn;
    const response = 1 / Math.sqrt((1 - r * r) ** 2 + (r / d.q) ** 2);
    best = Math.max(best, response * Math.abs(Math.sin(n * Math.PI * riderAt)));
  }
  return (strength * best) / (RIDER_THRESHOLD * d.q);
}

/** Whether the rider is thrown off. */
export function riderThrown(
  d: DrivenSonometer,
  riderAt: number,
  strength = 1,
): boolean | undefined {
  const e = riderExcitation(d, riderAt, strength);
  return e === undefined ? undefined : e >= 1;
}

/**
 * The band of vibrating lengths, [shortest, longest] in metres, over which harmonic n throws a
 * rider at its antinode, for a drive of the given strength. Solved exactly: the response
 * reaches RIDER_THRESHOLD · Q / strength where u = r² satisfies
 * u² − (2 − 1/Q²) u + 1 − 1/R² = 0, and l = n v √u / 2f. Undefined when the drive is too weak to
 * throw the rider at any length.
 */
export function resonanceBand(
  frequency: number,
  speed: number,
  q: number,
  strength = 1,
  n = 1,
): [number, number] | undefined {
  if (!positive(frequency) || !positive(speed) || !positive(q) || !harmonic(n)) return undefined;
  if (!positive(strength)) return undefined;
  const need = (RIDER_THRESHOLD * q) / strength;
  const b = 2 - 1 / (q * q);
  const disc = b * b - 4 * (1 - 1 / (need * need));
  if (disc < 0) return undefined;
  const root = Math.sqrt(disc);
  const uLo = (b - root) / 2;
  const uHi = (b + root) / 2;
  if (!(uHi > 0)) return undefined;
  // r = f / fₙ = 2lf / nv, so l = n v r / 2f. r rises with l.
  const toLength = (u: number) => (n * speed * Math.sqrt(Math.max(u, 0))) / (2 * frequency);
  return [toLength(uLo), toLength(uHi)];
}

/**
 * Amplitude of a tuning fork t seconds after a strike, from 1, decaying with time constant τ.
 * Struck on the bench instead of the rubber pad it starts at 0.85 and dies faster (0.6 τ).
 */
export function forkAmplitude(t: number, tau: number, onPad = true): number | undefined {
  if (!Number.isFinite(t) || !positive(tau)) return undefined;
  if (t < 0) return 0;
  return onPad ? Math.exp(-t / tau) : 0.85 * Math.exp(-t / (0.6 * tau));
}

/** One sonometer set-up: a wire, a load, a vibrating length and the harmonic shown. */
export interface SonometerSetup {
  /** Mass per unit length of the wire, kg m⁻¹. */
  readonly mu: number;
  /** Hanging load, hanger included, kg. */
  readonly load: number;
  /** Vibrating length between the bridges, m. */
  readonly length: number;
  /** g, m s⁻². Defaults to standard gravity. */
  readonly g?: number;
  /** Fraction of the load lost in the pulley. Defaults to 0. */
  readonly pulleyLoss?: number;
  /** Harmonic number. Defaults to 1. */
  readonly harmonic?: number;
}

/** Every readout of a set-up: T, v, fₙ and λₙ. */
export interface SonometerReadout {
  readonly tension: number;
  readonly speed: number;
  readonly frequency: number;
  readonly wavelength: number;
}

/** T, v, fₙ and λₙ for a set-up, or undefined if any input is outside the physical range. */
export function sonometer(s: SonometerSetup): SonometerReadout | undefined {
  const n = s.harmonic ?? 1;
  const tension = tensionFromLoad(s.load, s.g ?? STANDARD_GRAVITY, s.pulleyLoss ?? 0);
  if (tension === undefined) return undefined;
  const speed = waveSpeed(tension, s.mu);
  if (speed === undefined) return undefined;
  const frequency = harmonicFrequency(n, s.length, speed);
  const wavelength = harmonicWavelength(n, s.length);
  if (frequency === undefined || wavelength === undefined) return undefined;
  return { tension, speed, frequency, wavelength };
}

/**
 * Where the simple string breaks (design/mockups/ModelBreaks.dc.html).
 *
 * fₙ = n v / 2l takes the tension as fixed and the wire as perfectly flexible. Two things the
 * formula leaves out:
 *
 *   Stretching. A wire swinging with amplitude a in mode n is longer than the straight wire, so
 *   its tension rises (Kirchhoff 1883, Carrier 1945). With one mode, y = q(t) sin(nπx / l), the
 *   tension is T + E A (nπ q / l)² / 4 and q obeys the Duffing equation
 *   q̈ + ωₙ² q (1 + κ q²) = 0, κ = E A (nπ / l)² / 4T. Its exact frequency is
 *   f / fₙ = √(1 + κa²) · AGM(1, √(1 − m)), m = κa² / 2(1 + κa²),
 *   which is 1 + 3κa²/8 for small swings: the note rises as the swing grows.
 *
 *   Stiffness. A wire resists bending too: μω²y = T k²y + E I k⁴y with I = π d⁴ / 64. For a wire
 *   pinned at both bridges the modes stay sin(nπx / l), so exactly
 *   fₙ = n v / 2l · √(1 + B n²), B = π² E I / T l².
 */

/** Young's modulus of plain carbon steel (piano wire), Pa. */
export const STEEL_YOUNG_MODULUS = 200e9;

/** Arithmetic–geometric mean of two positive numbers (as in the pendulum's exact period). */
function agmOf(a: number, b: number): number {
  let x = a;
  let y = b;
  for (let i = 0; i < 64; i++) {
    const nx = (x + y) / 2;
    const ny = Math.sqrt(x * y);
    if (Math.abs(nx - ny) <= 1e-15 * nx) return nx;
    x = nx;
    y = ny;
  }
  return (x + y) / 2;
}

/** Cross-section of a round wire, π d² / 4, m². */
const wireArea = (wire: SonometerWire) => (Math.PI * wire.diameter * wire.diameter) / 4;

/**
 * How far the tension rises at the top of a swing of amplitude a in mode n: E A (nπa / l)² / 4,
 * in newtons.
 */
export function stretchTension(
  wire: SonometerWire,
  length: number,
  amplitude: number,
  n = 1,
  youngModulus = STEEL_YOUNG_MODULUS,
): number | undefined {
  if (!positive(length) || !harmonic(n) || !positive(youngModulus)) return undefined;
  if (!Number.isFinite(amplitude) || amplitude < 0) return undefined;
  const k = (n * Math.PI) / length;
  return (youngModulus * wireArea(wire) * (k * amplitude) ** 2) / 4;
}

/**
 * The note of a wire that stretches as it swings, over the formula's fₙ: exact for one mode of
 * the Kirchhoff–Carrier string. 1 for a vanishing swing; above 1 for any other.
 */
export function stretchFactor(
  wire: SonometerWire,
  tension: number,
  length: number,
  amplitude: number,
  n = 1,
  youngModulus = STEEL_YOUNG_MODULUS,
): number | undefined {
  if (!positive(tension)) return undefined;
  const rise = stretchTension(wire, length, amplitude, n, youngModulus);
  if (rise === undefined) return undefined;
  const ka2 = rise / tension;
  const m = ka2 / (2 * (1 + ka2));
  return result(Math.sqrt(1 + ka2) * agmOf(1, Math.sqrt(1 - m)));
}

/** The wire's stiffness number B = π² E I / T l², with I = π d⁴ / 64. */
export function stiffnessNumber(
  wire: SonometerWire,
  tension: number,
  length: number,
  youngModulus = STEEL_YOUNG_MODULUS,
): number | undefined {
  if (!positive(tension) || !positive(length) || !positive(youngModulus)) return undefined;
  const inertia = (Math.PI * wire.diameter ** 4) / 64;
  return result((Math.PI ** 2 * youngModulus * inertia) / (tension * length * length));
}

/** The note of a stiff wire over the formula's fₙ: √(1 + B n²), exact for pinned ends. */
export function stiffnessFactor(
  wire: SonometerWire,
  tension: number,
  length: number,
  n = 1,
  youngModulus = STEEL_YOUNG_MODULUS,
): number | undefined {
  if (!harmonic(n)) return undefined;
  const b = stiffnessNumber(wire, tension, length, youngModulus);
  return b === undefined ? undefined : Math.sqrt(1 + b * n * n);
}

/**
 * Damping lowers a mode's free note a little: the damped frequency over the undamped one,
 * √(1 − 1 / 4Q²).
 */
export function dampedFactor(q: number): number | undefined {
  if (!positive(q) || q <= 0.5) return undefined;
  return Math.sqrt(1 - 1 / (4 * q * q));
}
