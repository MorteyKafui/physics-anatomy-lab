/**
 * The light of hydrogen: one electron and a nucleus, by the Schrödinger equation (and Bohr before it).
 *
 * The electron can only have the energies E = −R∞hc μ/m ÷ n², n = 1, 2, 3… When it goes from a higher
 * level to a lower one, a photon takes the difference, so 1/λ = R (1/n₂² − 1/n₁²). The nucleus is not
 * fixed: both go round the point between them, which makes the energies less by μ/m = 1 ÷ (1 + m/M).
 * So R is a little different for every isotope, and heavy hydrogen was found that way.
 *
 * What is finer still is left out: relativity and spin split these lines by about 1 part in 10⁵.
 * Wavelengths are in a vacuum; in air they are 0.03% shorter. Energies in eV, masses in electron masses.
 * Cross-checked against validation/pa_validation/hydrogen.py.
 */
/** 1/m, for a nucleus too heavy to move, and its energy in eV. */
export const RYDBERG = 10973731.568157;
export const RYDBERG_EV = 13.60569312299;
/** Electron masses: the proton, and the nucleus of heavy hydrogen. */
export const PROTON = 1836.152673426;
export const DEUTERON = 3670.482967655;

/** How much less a level is for a nucleus that moves. */
export const nucleusShare = (nucleus: number): number => 1 / (1 + 1 / nucleus);
/** eV, less than 0 while the electron is held. */
export const hydrogenLevel = (n: number, nucleus = PROTON): number =>
  (-RYDBERG_EV * nucleusShare(nucleus)) / (n * n);
/** The wavelength of the light from a jump down, m. */
export const hydrogenLine = (from: number, to: number, nucleus = PROTON): number =>
  1 / (RYDBERG * nucleusShare(nucleus) * (1 / (to * to) - 1 / (from * from)));
/** Where a grating of so many lines a metre sends it, radians; NaN where it sends none. */
export const gratingAngle = (wavelength: number, lines: number, order = 1): number =>
  Math.asin(order * wavelength * lines);
