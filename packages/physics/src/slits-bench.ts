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
