/**
 * The resonance tube: a glass tube closed at the bottom by water, with a struck tuning fork held
 * over its open mouth.
 *
 * Lengths are in metres, frequencies in hertz, times in seconds, temperatures in degrees Celsius.
 * Every function is pure. An input outside the physical range gives `undefined`, never NaN.
 *
 * The air column is a pipe closed at one end. The water surface is a displacement node (and a
 * pressure antinode); the displacement antinode sits a little above the open mouth, by the end
 * correction e ≈ 0.6 r for an unflanged tube of internal radius r. The column resonates when its
 * effective length is an odd number of quarter wavelengths:
 *
 *   L + e = (2n − 1) λ / 4,   λ = v / f,
 *
 * where L is read on the rule from the mouth down to the water surface. With the bottom open too,
 * there is a displacement antinode a little beyond each end, and it resonates at every whole number
 * of half wavelengths instead: L + 2e = n λ / 2. Its resonance is broad
 * (quality factor Q ≈ 25–35), so the loudest point is a judgement.
 */

/** Ratio of the principal heat capacities of dry air. */
export const AIR_GAMMA = 1.4;
/** Molar gas constant, J mol⁻¹ K⁻¹ (CODATA 2018, exact). */
export const GAS_CONSTANT = 8.314462618;
/** Molar mass of dry air, kg mol⁻¹. */
export const AIR_MOLAR_MASS = 0.0289647;
/** The end correction of an unflanged tube, as a fraction of its internal radius. */
export const END_CORRECTION_FACTOR = 0.6;
/** Highest overtone searched for the loudness, so a long column at a high fork still answers. */
const MAX_MODE = 40;

export interface ResonanceTube {
  /** Length of the glass tube, in metres (about 1 m in a school laboratory). */
  readonly length: number;
  /** Internal radius of the tube, in metres. */
  readonly radius: number;
  /** Temperature of the air in the tube, in °C. */
  readonly temperatureC: number;
  /** Quality factor of the air column's resonance. Defaults to 30. */
  readonly q?: number;
  /** End correction as a fraction of the radius. Defaults to 0.6. */
  readonly endCorrectionFactor?: number;
  /** Its far end is open to the room, not closed by water. */
  readonly open?: boolean;
}

/** The column's length as the wave has it: past the mouth by e, and past the other end if it is open. */
const reachOf = (tube: ResonanceTube, airColumn: number) =>
  airColumn + (tube.open ? 2 : 1) * endCorrection(tube)!;
/** How many quarter wavelengths the n-th resonance has: 1, 3, 5 … closed, and 2, 4, 6 … open. */
const quarters = (tube: ResonanceTube, n: number) => (tube.open ? 2 * n : 2 * n - 1);

const positive = (x: number): boolean => Number.isFinite(x) && x > 0;

function valid(tube: ResonanceTube): boolean {
  const {
    length,
    radius,
    temperatureC,
    q = 30,
    endCorrectionFactor = END_CORRECTION_FACTOR,
  } = tube;
  return (
    positive(length) &&
    positive(radius) &&
    radius < length &&
    Number.isFinite(temperatureC) &&
    temperatureC > -273.15 &&
    Number.isFinite(q) &&
    q > 0.5 &&
    Number.isFinite(endCorrectionFactor) &&
    endCorrectionFactor >= 0
  );
}

/** The speed of sound in dry air at a temperature, from the ideal gas: v = √(γRT / M). */
export function speedOfSound(temperatureC: number): number | undefined {
  if (!Number.isFinite(temperatureC) || temperatureC <= -273.15) return undefined;
  return Math.sqrt((AIR_GAMMA * GAS_CONSTANT * (temperatureC + 273.15)) / AIR_MOLAR_MASS);
}

/** The end correction e of the tube, in metres. */
export function endCorrection(tube: ResonanceTube): number | undefined {
  if (!valid(tube)) return undefined;
  return (tube.endCorrectionFactor ?? END_CORRECTION_FACTOR) * tube.radius;
}

/** The wavelength of the fork's note in the tube's air, λ = v / f. */
export function wavelength(tube: ResonanceTube, frequency: number): number | undefined {
  if (!valid(tube) || !positive(frequency)) return undefined;
  return speedOfSound(tube.temperatureC)! / frequency;
}

/**
 * The air column length L (mouth to water) of the n-th resonance for a fork of frequency f:
 * L = (2n − 1) v / 4f − e, or n v / 2f − 2e with both ends open. Undefined when n is not a whole number of at least 1, or when the
 * resonance would need the water above the mouth (L ≤ 0). It may be longer than the tube: use
 * `resonanceLengths` for the ones that can be found.
 */
export function resonanceLength(
  tube: ResonanceTube,
  frequency: number,
  n: number,
): number | undefined {
  if (!Number.isInteger(n) || n < 1) return undefined;
  const lambda = wavelength(tube, frequency);
  if (lambda === undefined) return undefined;
  const l = (quarters(tube, n) * lambda) / 4 - reachOf(tube, 0);
  return l > 0 ? l : undefined;
}

/** Every resonance length for the fork that fits in the tube, shortest first. */
export function resonanceLengths(tube: ResonanceTube, frequency: number): number[] {
  const out: number[] = [];
  for (let n = 1; n <= MAX_MODE; n++) {
    const l = resonanceLength(tube, frequency, n);
    if (l === undefined) {
      // L₁ can be undefined (water above the mouth) while L₂ is not; stop only past the tube.
      if (wavelength(tube, frequency) === undefined) return out;
      continue;
    }
    if (l > tube.length) return out;
    out.push(l);
  }
  return out;
}

/**
 * The frequency of the column's n-th mode (n = 1 is the fundamental): f = (2n − 1) v / 4(L + e), or
 * n v / 2(L + 2e) with both ends open.
 */
export function columnFrequency(
  tube: ResonanceTube,
  airColumn: number,
  n: number,
): number | undefined {
  if (!valid(tube) || !Number.isInteger(n) || n < 1) return undefined;
  if (!positive(airColumn) || airColumn > tube.length) return undefined;
  const v = speedOfSound(tube.temperatureC)!;
  return (quarters(tube, n) * v) / (4 * reachOf(tube, airColumn));
}

/**
 * How loud the air column sounds with a fork of frequency f over it, relative to a fork exactly
 * at resonance: 0 is silent, 1 is the loudest. Each mode of the column answers like a driven,
 * damped oscillator, A = 1 / √((1 − r²)² + (r / Q)²) with r = f / fₙ, divided by Q so that a
 * fork exactly on a mode gives 1; the loudest mode is heard. (For Q ≈ 30 the true peak sits a
 * hair below fₙ and is 1.0001 at most.)
 */
export function loudness(
  tube: ResonanceTube,
  airColumn: number,
  frequency: number,
): number | undefined {
  if (!positive(frequency)) return undefined;
  if (columnFrequency(tube, airColumn, 1) === undefined) return undefined;
  const q = tube.q ?? 30;
  let best = 0;
  for (let n = 1; n <= MAX_MODE; n++) {
    const r = frequency / columnFrequency(tube, airColumn, n)!;
    best = Math.max(best, 1 / Math.sqrt((1 - r * r) ** 2 + (r / q) ** 2));
  }
  return best / q;
}

/** Loudness in decibels relative to resonance (0 dB at resonance, negative elsewhere). */
export function loudnessDb(
  tube: ResonanceTube,
  airColumn: number,
  frequency: number,
): number | undefined {
  const a = loudness(tube, airColumn, frequency);
  return a === undefined ? undefined : 20 * Math.log10(a);
}

/**
 * How long a school fork struck on a rubber pad rings: the time constant τ, in seconds, of its
 * decay exp(−t / τ). The decay itself is `forkAmplitude` in `sonometer.ts`, shared by both forks.
 */
export const FORK_TAU = 4;

export interface StandingWave {
  /** The wavelength in the tube's air, in metres. */
  readonly wavelength: number;
  /** Depth below the mouth of each displacement node (the water surface is the last), in metres. */
  readonly nodes: readonly number[];
  /**
   * Depth below the mouth of each displacement antinode, in metres. The top one is above the
   * mouth by the end correction, so its depth is negative.
   */
  readonly antinodes: readonly number[];
  /** The sound's loudness, 0 to 1 (see `loudness`). */
  readonly amplitude: number;
}

/**
 * The standing wave's shape at a depth below the mouth: the air's displacement (upwards positive)
 * and its pressure change, each as a share of its largest. From the water, a node, they go as sin(kx)
 * and cos(kx) with x measured up from it; from an open end's antinode, as cos(kx) and −sin(kx).
 */
export function waveShape(
  tube: ResonanceTube,
  airColumn: number,
  frequency: number,
  depth: number,
): { displacement: number; pressure: number } | undefined {
  const lambda = wavelength(tube, frequency);
  if (lambda === undefined || !Number.isFinite(depth)) return undefined;
  const foot = tube.open ? airColumn + endCorrection(tube)! : airColumn;
  if (depth > foot || depth < -endCorrection(tube)!) return undefined;
  const kx = ((2 * Math.PI) / lambda) * (foot - depth);
  return tube.open
    ? { displacement: Math.cos(kx), pressure: -Math.sin(kx) }
    : { displacement: Math.sin(kx), pressure: Math.cos(kx) };
}

/**
 * The standing wave in the air column, for the drawing. Measured from the water surface (a
 * displacement node), the air's displacement amplitude goes as sin(kx) and the pressure change as
 * cos(kx), with k = 2π / λ. Nodes and antinodes are given as depths below the mouth, deepest last.
 */
export function standingWave(
  tube: ResonanceTube,
  airColumn: number,
  frequency: number,
): StandingWave | undefined {
  const amplitude = loudness(tube, airColumn, frequency);
  if (amplitude === undefined) return undefined;
  const lambda = wavelength(tube, frequency)!;
  const e = endCorrection(tube)!;
  const nodes: number[] = [];
  const antinodes: number[] = [];
  // Heights above the water: nodes at mλ/2, antinodes at (2m + 1)λ/4, up to the antinode
  // above the mouth (height L + e, depth −e).
  // With the bottom open the two change places, counted from the antinode e below it.
  const foot = tube.open ? airColumn + e : airColumn;
  const [halves, odd] = tube.open ? [antinodes, nodes] : [nodes, antinodes];
  for (let m = 0; (m * lambda) / 2 <= foot + (tube.open ? e : 0) + 1e-12; m++)
    halves.push(foot - (m * lambda) / 2);
  for (let m = 0; ((2 * m + 1) * lambda) / 4 <= foot + e; m++)
    odd.push(foot - ((2 * m + 1) * lambda) / 4);
  nodes.reverse();
  antinodes.reverse();
  return { wavelength: lambda, nodes, antinodes, amplitude };
}

/**
 * The air at a depth below the mouth, at a phase ωt of the fork's cycle: its displacement (along
 * the tube, upwards positive) and its pressure change, both relative to their largest values at
 * resonance. Undefined below the water (or past the open end's antinode) or above the end-corrected
 * top of the column.
 */
export function airAt(
  tube: ResonanceTube,
  airColumn: number,
  frequency: number,
  depth: number,
  phase: number,
): { displacement: number; pressure: number } | undefined {
  const amplitude = loudness(tube, airColumn, frequency);
  const shape = waveShape(tube, airColumn, frequency, depth);
  if (amplitude === undefined || !shape || !Number.isFinite(phase)) return undefined;
  const c = Math.cos(phase);
  return {
    displacement: amplitude * shape.displacement * c,
    pressure: amplitude * shape.pressure * c,
  };
}

/**
 * The two waves that make the standing wave, at a depth below the mouth and a phase ωt of the
 * fork's cycle: the one going down to the water and the one coming back up from it, on the scale
 * of `airAt`. Each is half the standing wave's size, sin(kx ± ωt) with x measured up from the
 * water, and the two add to the air's displacement: ½ sin(kx + ωt) + ½ sin(kx − ωt) = sin kx cos ωt.
 * From an open end they are cosines instead: it sends sound back without turning it over.
 */
export function airWaves(
  tube: ResonanceTube,
  airColumn: number,
  frequency: number,
  depth: number,
  phase: number,
  /** Its loudness, where it is known already: a drawing asks for many places at once. */
  amplitude = loudness(tube, airColumn, frequency),
): { down: number; up: number } | undefined {
  const shape = waveShape(tube, airColumn, frequency, depth);
  if (amplitude === undefined || !shape || !Number.isFinite(phase)) return undefined;
  const { displacement, pressure } = shape;
  const [c, s] = [Math.cos(phase), Math.sin(phase)];
  return {
    down: (amplitude / 2) * (displacement * c + pressure * s),
    up: (amplitude / 2) * (displacement * c - pressure * s),
  };
}

export interface Echoes {
  /** The share of the sound's size that is left after once down the tube and back. */
  readonly kept: number;
  /** How far each echo is behind the one before it as it sets off down again, radians, −π to π. */
  readonly late: number;
  /** How many times the first sound's size they all add up to. */
  readonly builds: number;
}

/**
 * The echoes in the tube: sound goes down, comes back, and goes down again with what the fork is
 * sending by then. Water turns the air's movement over as it sends it back, half a cycle; an open end
 * does not. A column of quality factor Q keeps exp(−ωT ⁄ 2Q) of the size in a time T. The echoes add as
 * 1 + z + z² + … = 1 ⁄ (1 − z), with z = kept × exp(−i late).
 */
export function echoes(
  tube: ResonanceTube,
  airColumn: number,
  frequency: number,
): Echoes | undefined {
  if (columnFrequency(tube, airColumn, 1) === undefined || !positive(frequency)) return undefined;
  const along = ((2 * Math.PI) / wavelength(tube, frequency)!) * reachOf(tube, airColumn);
  const kept = Math.exp(-along / (tube.q ?? 30));
  const turned = 2 * along + (tube.open ? 0 : Math.PI);
  const late = turned - 2 * Math.PI * Math.round(turned / (2 * Math.PI));
  return { kept, late, builds: 1 / Math.hypot(1 - kept * Math.cos(late), kept * Math.sin(late)) };
}

/**
 * The speed of sound found from two successive resonances, v = 2f (L₂ − L₁), which needs no end
 * correction; and e from them, e = (L₂ − 3L₁) / 2, or (L₂ − 2L₁) / 2 with both ends open.
 */
export function fromTwoResonances(
  frequency: number,
  first: number,
  second: number,
  open = false,
): { speed: number; endCorrection: number } | undefined {
  if (!positive(frequency) || !positive(first) || !positive(second) || second <= first)
    return undefined;
  return {
    speed: 2 * frequency * (second - first),
    endCorrection: (second - (open ? 2 : 3) * first) / 2,
  };
}

/**
 * Where the tube's formula breaks (design/mockups/ModelBreaks.dc.html).
 *
 * L₁ = λ/4 − e takes sound in the tube to travel at its free-air speed. Near the wall the air is
 * held back by viscosity and its heat leaks into the glass, in layers a fraction of a millimetre
 * thick; in a narrow tube those layers are a large share of the air, and sound is slower
 * (Kirchhoff 1868):
 *
 *   v_tube = v (1 − δ),  δ = (1 / r) √(ν / 2ω) (1 + (γ − 1) / √Pr),
 *
 * with ν = η / ρ the air's kinematic viscosity and Pr its Prandtl number. Valid while the layers
 * are thin next to the radius (δ small). The plane wave the formula assumes also needs the tube
 * narrow next to the wavelength: above f = 1.8412 v / 2πr (the first zero of J₁′) sound can cross
 * the tube as well as run along it.
 */

/** Prandtl number of air near room temperature. */
export const AIR_PRANDTL = 0.71;
/** Standard atmospheric pressure, Pa. */
export const ATMOSPHERE = 101325;
/** Sutherland's law for air: η₀ at T₀, and the constant S. */
const SUTHERLAND = { eta0: 1.716e-5, t0: 273.15, s: 110.4 } as const;
/** The first zero of J₁′, where the tube's first cross mode starts to carry sound. */
export const FIRST_CROSS_MODE = 1.8411837813406593;

/** Viscosity of air at a temperature, Pa s (Sutherland's law). */
export function airViscosity(temperatureC: number): number | undefined {
  if (!Number.isFinite(temperatureC) || temperatureC <= -273.15) return undefined;
  const t = temperatureC + 273.15;
  const { eta0, t0, s } = SUTHERLAND;
  return eta0 * (t / t0) ** 1.5 * ((t0 + s) / (t + s));
}

/** Density of dry air at a temperature and pressure, kg m⁻³: ρ = p M / R T. */
export function airDensityAt(temperatureC: number, pressure = ATMOSPHERE): number | undefined {
  if (!Number.isFinite(temperatureC) || temperatureC <= -273.15 || !positive(pressure))
    return undefined;
  return (pressure * AIR_MOLAR_MASS) / (GAS_CONSTANT * (temperatureC + 273.15));
}

/** The fraction δ by which the wall slows sound in the tube at frequency f (Kirchhoff). */
export function wallSlowing(tube: ResonanceTube, frequency: number): number | undefined {
  if (!valid(tube) || !positive(frequency)) return undefined;
  const nu = airViscosity(tube.temperatureC)! / airDensityAt(tube.temperatureC)!;
  const omega = 2 * Math.PI * frequency;
  return (
    (Math.sqrt(nu / (2 * omega)) / tube.radius) * (1 + (AIR_GAMMA - 1) / Math.sqrt(AIR_PRANDTL))
  );
}

/** L for the n-th resonance with sound slowed by the wall: (2n − 1) v(1 − δ) / 4f − e, m. */
export function resonanceLengthWithWall(
  tube: ResonanceTube,
  frequency: number,
  n: number,
): number | undefined {
  if (!Number.isInteger(n) || n < 1) return undefined;
  const lambda = wavelength(tube, frequency);
  const d = wallSlowing(tube, frequency);
  if (lambda === undefined || d === undefined || d >= 1) return undefined;
  const l = (quarters(tube, n) * lambda * (1 - d)) / 4 - reachOf(tube, 0);
  return l > 0 ? l : undefined;
}

/** The lowest frequency at which sound can cross the tube as well as run along it, Hz. */
export function crossModeFrequency(tube: ResonanceTube): number | undefined {
  if (!valid(tube)) return undefined;
  return (FIRST_CROSS_MODE * speedOfSound(tube.temperatureC)!) / (2 * Math.PI * tube.radius);
}
