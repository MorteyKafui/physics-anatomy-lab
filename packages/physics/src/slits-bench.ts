/**
 * Slits on an optical bench: where the light of a laser falls on a flat screen, for the laser and
 * slits simulation. The brightness is the far-field pattern of ./diffraction.ts; this adds the
 * bench's own geometry.
 *
 * Light from two neighbouring slits, d apart, reaches a place y from the middle of a screen D away
 * along paths that differ by
 *
 *   Δ = d sin θ,     sin θ = y / √(y² + D²).
 *
 * It is bright where Δ is a whole number m of wavelengths and dark, for two slits, halfway between.
 * So the m-th bright fringe is at y = D tan θ with sin θ = mλ/d, exactly. For small angles tan θ and
 * sin θ are the same and the fringes are evenly spaced, λD/d apart: the school formula.
 *
 * A grating is the same thing with hundreds of lines in the beam; see `gratingBrightness`.
 *
 * A laser's wavelength is quoted in a vacuum; in air of index n it is λ/n.
 *
 * Cross-checked against validation/pa_validation/slits_bench.py, which finds the bright fringes as
 * the places where the two paths, measured point to point, differ by whole wavelengths. Metres.
 */
import { slitsIntensity, type Slits } from "./diffraction";

/** Speed of light in a vacuum, m s⁻¹ (exact, SI). */
export const SPEED_OF_LIGHT = 299792458;

/**
 * Refractive index of dry air at 15 °C and one atmosphere for visible light (589 nm): 1.000277
 * (Ciddor, Applied Optics 35, 1566, 1996).
 */
export const AIR_INDEX = 1.000277;

const positive = (...values: number[]) => values.every((v) => v > 0 && Number.isFinite(v));

/** The sine of the angle to a place y from the middle of a screen `distance` away. */
export const sineAt = (y: number, distance: number) => y / Math.hypot(y, distance);

/** The school formula: bright fringes λD/d apart. */
export function fringeSpacing(wavelength: number, distance: number, spacing: number) {
  if (!positive(wavelength, distance, spacing))
    throw new RangeError("wavelength, distance and spacing must be positive");
  return (wavelength * distance) / spacing;
}

/**
 * Where the m-th bright fringe falls, exactly, in a medium of index `index`; undefined where there
 * is none (the light would have to leave at more than a right angle).
 */
export function brightFringe(
  order: number,
  wavelength: number,
  distance: number,
  spacing: number,
  index = 1,
): number | undefined {
  if (!positive(wavelength, distance, spacing, index))
    throw new RangeError("wavelength, distance, spacing and index must be positive");
  const sine = (order * wavelength) / (index * spacing);
  if (Math.abs(sine) >= 1) return undefined;
  return (distance * sine) / Math.sqrt(1 - sine * sine);
}

/** How much longer the path from one slit is than from its neighbour, at y on the screen. */
export const pathDifference = (y: number, distance: number, spacing: number) =>
  spacing * sineAt(y, distance);

/** Brightness at y on the screen, as a share of the middle's. */
export const brightnessAt = (slits: Slits, y: number, distance: number) =>
  slitsIntensity(slits, sineAt(y, distance));

/** How many waves pass a point each second, Hz. */
export function lightFrequency(wavelength: number) {
  if (!positive(wavelength)) throw new RangeError("wavelength must be positive");
  return SPEED_OF_LIGHT / wavelength;
}

/** A grating in a laser's beam, and the flat screen past it. Lengths in metres. */
export interface GratingBench {
  /** From one line to the next: one millimetre shared among its lines. */
  readonly spacing: number;
  /** How much of each spacing lets light through, m. */
  readonly gap: number;
  readonly wavelength: number;
  readonly distance: number;
  /** The beam's radius, where it is down to 1/e² (14%) of its middle's brightness. */
  readonly beam: number;
}

/** The highest order there is on each side: past it the light would leave at over a right angle. */
export const highestOrder = (wavelength: number, spacing: number) =>
  Math.ceil(spacing / wavelength) - 1;

/**
 * Brightness at y on the screen, as a share of the middle spot's. So many lines are lit that each
 * order is a thin beam of its own, as wide as the laser's: over a metre it hardly spreads, and a flat
 * screen cuts it to the same width at any angle. What limits a spot is the beam, not the grating.
 * Each order's share is what one gap sends that way, as for the slits.
 */
export function gratingBrightness(g: GratingBench, y: number, spots = gratingSpots(g)): number {
  let sum = 0;
  for (const spot of spots) {
    const off = (y - spot.place) / g.beam;
    if (Math.abs(off) < 5) sum += spot.share * Math.exp(-2 * off * off);
  }
  return sum;
}

/** Every spot of a grating: how far from the middle, m, and how bright beside the middle one. */
export function gratingSpots(g: GratingBench): { place: number; share: number }[] {
  if (!positive(g.spacing, g.gap, g.wavelength, g.distance, g.beam) || g.gap >= g.spacing)
    throw new RangeError(
      "a grating's sizes must be positive, and its gaps narrower than its lines",
    );
  const slit = { count: 1, width: g.gap, spacing: g.spacing, wavelength: g.wavelength };
  const most = highestOrder(g.wavelength, g.spacing);
  return Array.from({ length: 2 * most + 1 }, (_, i) => {
    const place = brightFringe(i - most, g.wavelength, g.distance, g.spacing)!;
    return { place, share: slitsIntensity(slit, sineAt(place, g.distance)) };
  });
}
